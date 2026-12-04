import { create } from "zustand";
import {
  doc,
  setDoc,
  updateDoc,
  onSnapshot,
  getDoc,
  serverTimestamp,
  type Unsubscribe,
} from "firebase/firestore";
import { db } from "@/firebase/config";
import type { GameState, PlayerColor, PlayerState, SeatStatus } from "@/types";
import {
  applyMove,
  createInitialGame,
  getMovableTokens,
  rollDice as rollDiceValue,
  skipTurn,
  sortedTurnOrderColors,
} from "@/game/ludoEngine";
import { chooseComputerMove } from "@/game/ai";
import { applyEmote } from "@/game/emotes";

export type PlayMode = "computer" | "multiplayer";

interface Seat {
  color: PlayerColor;
  name: string;
  uid: string | null;
  status: SeatStatus;
}

interface RoomMeta {
  code: string;
  hostUid: string;
  maxPlayers: number;
  started: boolean;
  seats: Seat[];
}

interface GameStoreState {
  mode: PlayMode | null;
  roomCode: string | null;
  myColor: PlayerColor | null;
  myUid: string | null;
  room: RoomMeta | null;
  game: GameState | null;
  isHost: boolean;
  /** Several people sharing one device: every human seat is controlled locally. */
  passAndPlay: boolean;
  unsubscribe: Unsubscribe | null;

  startComputerGame: (humanName: string, opponents: number) => void;
  startPassAndPlay: (playerCount: number) => void;
  createRoom: (hostUid: string, hostName: string, maxPlayers: number) => Promise<string>;
  joinRoom: (code: string, uid: string, name: string) => Promise<void>;
  addComputerSeat: (code: string) => Promise<void>;
  startMultiplayerGame: () => Promise<void>;
  roll: () => Promise<void>;
  selectToken: (tokenId: string) => Promise<void>;
  sendEmote: (emoji: string) => Promise<void>;
  leaveRoom: () => void;
  reset: () => void;
}

/**
 * Firestore's web-client promises only resolve once the server acknowledges
 * the request — if the connection can't be established (blocked websocket/
 * long-polling, offline, misconfigured project) they hang forever instead of
 * rejecting. Race them against a timeout so the UI can surface a real error.
 */
function withTimeout<T>(promise: Promise<T>, ms: number, message: string): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(message)), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });
}

function makeRoomCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return Array.from({ length: 6 }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
}

function emptySeats(host: Seat): Seat[] {
  const colors = sortedTurnOrderColors(4);
  return colors.map((color, i) => (i === 0 ? host : { color, name: "", uid: null, status: "empty" as SeatStatus }));
}

export const useGameStore = create<GameStoreState>((set, get) => ({
  mode: null,
  roomCode: null,
  myColor: null,
  myUid: null,
  room: null,
  game: null,
  isHost: false,
  passAndPlay: false,
  unsubscribe: null,

  startPassAndPlay: (playerCount) => {
    const total = Math.min(4, Math.max(2, playerCount));
    const colors = sortedTurnOrderColors(total);
    const seats = colors.map((color, i) => ({
      color,
      name: `Player ${i + 1}`,
      uid: `local-${i}`,
      status: "human" as SeatStatus,
    }));
    set({
      mode: "computer",
      roomCode: null,
      myColor: colors[0],
      myUid: "local-0",
      isHost: true,
      room: null,
      passAndPlay: true,
      game: createInitialGame(seats),
    });
  },

  startComputerGame: (humanName, opponents) => {
    const total = Math.min(4, Math.max(2, opponents + 1));
    const colors = sortedTurnOrderColors(total);
    const seats = colors.map((color, i) => ({
      color,
      name: i === 0 ? humanName || "You" : `Computer ${i}`,
      uid: i === 0 ? "local-human" : null,
      status: (i === 0 ? "human" : "computer") as SeatStatus,
    }));
    const game = createInitialGame(seats);
    set({
      mode: "computer",
      roomCode: null,
      myColor: colors[0],
      myUid: "local-human",
      isHost: true,
      room: null,
      passAndPlay: false,
      game,
    });
  },

  createRoom: async (hostUid, hostName, maxPlayers) => {
    const code = makeRoomCode();
    const host: Seat = { color: "red", name: hostName, uid: hostUid, status: "human" };
    const seats = emptySeats(host);
    const room: RoomMeta = { code, hostUid, maxPlayers, started: false, seats };
    await withTimeout(
      setDoc(doc(db, "rooms", code), { ...room, createdAt: serverTimestamp() }),
      10000,
      "Couldn't reach the server. Check your connection and try again."
    );

    const unsub = get().unsubscribe;
    if (unsub) unsub();
    const newUnsub = onSnapshot(doc(db, "rooms", code), (snap) => {
      applyRoomSnapshot(snap.data(), hostUid, set);
    });

    set({
      mode: "multiplayer",
      roomCode: code,
      myColor: "red",
      myUid: hostUid,
      isHost: true,
      passAndPlay: false,
      unsubscribe: newUnsub,
    });
    return code;
  },

  joinRoom: async (codeRaw, uid, name) => {
    const code = codeRaw.trim().toUpperCase();
    const ref = doc(db, "rooms", code);
    const snap = await withTimeout(getDoc(ref), 10000, "Couldn't reach the server. Check your connection and try again.");
    if (!snap.exists()) throw new Error("Room not found. Check the code and try again.");
    const data = snap.data() as any;
    if (data.started) throw new Error("This game has already started.");

    const seats: Seat[] = data.seats;
    const freeIndex = seats.findIndex((s: Seat) => s.status === "empty");
    if (freeIndex === -1) throw new Error("Room is full.");

    seats[freeIndex] = { ...seats[freeIndex], name, uid, status: "human" };
    await withTimeout(updateDoc(ref, { seats }), 10000, "Couldn't reach the server. Check your connection and try again.");

    const unsub = get().unsubscribe;
    if (unsub) unsub();
    const newUnsub = onSnapshot(ref, (s) => applyRoomSnapshot(s.data(), uid, set));

    set({
      mode: "multiplayer",
      roomCode: code,
      myColor: seats[freeIndex].color,
      myUid: uid,
      isHost: data.hostUid === uid,
      passAndPlay: false,
      unsubscribe: newUnsub,
    });
  },

  addComputerSeat: async (code) => {
    const ref = doc(db, "rooms", code);
    const snap = await getDoc(ref);
    if (!snap.exists()) return;
    const data = snap.data() as any;
    const seats: Seat[] = data.seats;
    const freeIndex = seats.findIndex((s: Seat) => s.status === "empty");
    if (freeIndex === -1) return;
    const computerCount = seats.filter((s) => s.status === "computer").length;
    seats[freeIndex] = { ...seats[freeIndex], name: `Computer ${computerCount + 1}`, uid: null, status: "computer" };
    await updateDoc(ref, { seats });
  },

  startMultiplayerGame: async () => {
    const { roomCode, room } = get();
    if (!roomCode || !room) return;
    const activeSeats = room.seats.filter((s) => s.status !== "empty");
    const game = createInitialGame(activeSeats);
    await updateDoc(doc(db, "rooms", roomCode), { started: true, game });
  },

  roll: async () => {
    const { game, mode, roomCode } = get();
    if (!game || game.phase !== "rolling") return;
    const dice = rollDiceValue();
    const movable = getMovableTokens(game, dice);
    const roller = game.players[game.turnIndex];
    const lastRoll = { value: dice, color: roller.color, at: Date.now() };

    if (movable.length === 0) {
      // Show the roll briefly before passing the turn, so players see what happened.
      const showing: GameState = {
        ...game,
        diceValue: dice,
        phase: "moving",
        movableTokenIds: [],
        lastRoll,
        lastAction: `${roller.name} rolled ${dice}, no moves`,
      };
      await persist(mode, roomCode, showing, set);
      setTimeout(async () => {
        const latest = get().game;
        if (!latest || latest.lastRoll?.at !== lastRoll.at) return;
        await persist(get().mode, get().roomCode, skipTurn(latest), set);
        maybeRunComputerTurn(get, set);
      }, 1000);
      return;
    }

    const nextState: GameState = { ...game, diceValue: dice, phase: "moving", movableTokenIds: movable, lastRoll };
    await persist(mode, roomCode, nextState, set);

    const currentPlayer = game.players[game.turnIndex];
    if (currentPlayer.status === "computer") {
      setTimeout(() => {
        const latest = get().game;
        if (!latest) return;
        const tokenId = chooseComputerMove(latest, movable, dice);
        get().selectToken(tokenId);
      }, 1000); // let the dice finish rolling and show its value before the computer moves
    }
  },

  selectToken: async (tokenId) => {
    const { game, mode, roomCode } = get();
    if (!game || game.phase !== "moving" || !game.diceValue) return;
    if (!game.movableTokenIds.includes(tokenId)) return;
    const { state } = applyMove(game, tokenId, game.diceValue);
    await persist(mode, roomCode, state, set);
    maybeRunComputerTurn(get, set);
  },

  sendEmote: async (emoji) => {
    const { game, mode, roomCode, myColor, passAndPlay } = get();
    if (!game) return;
    // In pass & play everyone shares one device, so the reaction belongs to
    // whoever's turn it is; otherwise it's always this client's own color.
    const senderColor = passAndPlay ? game.players[game.turnIndex].color : myColor;
    if (!senderColor) return;
    const next = applyEmote(game, senderColor, emoji);
    if (!next) return; // still on cooldown — UI already prevents this, but double-check
    await persist(mode, roomCode, next, set);
  },

  leaveRoom: () => {
    const unsub = get().unsubscribe;
    if (unsub) unsub();
    set({ mode: null, roomCode: null, myColor: null, room: null, game: null, isHost: false, passAndPlay: false, unsubscribe: null });
  },

  reset: () => {
    const unsub = get().unsubscribe;
    if (unsub) unsub();
    set({ mode: null, roomCode: null, myColor: null, myUid: null, room: null, game: null, isHost: false, unsubscribe: null });
  },
}));

function applyRoomSnapshot(data: any, myUid: string, set: (partial: Partial<GameStoreState>) => void) {
  if (!data) return;
  set({
    room: { code: data.code, hostUid: data.hostUid, maxPlayers: data.maxPlayers, started: data.started, seats: data.seats },
    game: data.game ?? null,
    isHost: data.hostUid === myUid,
  });
}

async function persist(
  mode: PlayMode | null,
  roomCode: string | null,
  state: GameState,
  set: (partial: Partial<GameStoreState>) => void
) {
  if (mode === "multiplayer" && roomCode) {
    await updateDoc(doc(db, "rooms", roomCode), { game: state });
  } else {
    set({ game: state });
  }
}

function maybeRunComputerTurn(get: () => GameStoreState, set: (p: Partial<GameStoreState>) => void) {
  const { game, mode } = get();
  if (!game || game.phase === "finished") return;
  const currentPlayer = game.players[game.turnIndex];
  if (currentPlayer.status === "computer" && game.phase === "rolling") {
    setTimeout(() => {
      get().roll();
    }, 1100); // after the previous token finishes hopping
  }
}

import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import express from 'express';
import cors from 'cors';
import { Server } from 'socket.io';
import { isValidSlot, RoomManager, sanitizeRoomId, VALID_SOCIAL_KINDS } from './rooms.js';
import type {
  AvatarUpdatePayload,
  CatPetPayload,
  CharacterState,
  ChatPayload,
  EmotePayload,
  FridgeEatPayload,
  GardenPlantPayload,
  GardenPlotPayload,
  InteractPayload,
  JoinRoomPayload,
  KitchenCookPayload,
  MovePayload,
  PlayerStatsPayload,
  SocialPayload,
  SpeakingPayload,
  WeatherPayload,
} from './types.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config({ path: path.resolve(__dirname, '../.env'), override: true });

const PORT = Number(process.env.PORT || 3001);
const ALLOWED_EMOTES = new Set(['😂', '🔥', '❤️', '💀', '💤']);

const app = express();
app.set('trust proxy', 1);
app.use(cors({ origin: true, credentials: true }));
app.use(express.json());

const roomManager = new RoomManager();

// Endpoint konfigurasi publik (hanya Client ID, bukan Secret) agar build Docker/HF Spaces
// tetap jalan mulus meski VITE_DISCORD_CLIENT_ID hanya diset saat runtime!
app.get('/api/config', (_req, res) => {
  res.json({
    discordClientId: process.env.DISCORD_CLIENT_ID || process.env.VITE_DISCORD_CLIENT_ID || '',
  });
});

app.get('/api/health', (_req, res) => {
  const stats = roomManager.getStats();
  res.json({
    status: 'ok',
    uptimeSeconds: Math.round(process.uptime()),
    ...stats,
  });
});

// Endpoint cek daftar slot role eksklusif yang sedang terisi di suatu Room ID (untuk layar login)
app.get('/api/rooms/:roomId/slots', (req, res) => {
  const roomId = sanitizeRoomId(req.params.roomId);
  res.json({
    roomId,
    occupiedSlots: roomManager.getOccupiedSlots(roomId),
  });
});

// Endpoint OAuth2 Token Exchange untuk Discord Activities Embedded App SDK
app.post('/api/token', async (req, res) => {
  const code = typeof req.body?.code === 'string' ? req.body.code.trim() : '';
  if (!code) {
    res.status(400).json({ error: 'Parameter "code" wajib diisi.' });
    return;
  }

  const clientId = process.env.DISCORD_CLIENT_ID || process.env.VITE_DISCORD_CLIENT_ID;
  const clientSecret = process.env.DISCORD_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    res.status(500).json({
      error:
        'DISCORD_CLIENT_ID dan DISCORD_CLIENT_SECRET belum dikonfigurasi di file .env server.',
    });
    return;
  }

  try {
    const tokenResponse = await fetch('https://discord.com/api/oauth2/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        grant_type: 'authorization_code',
        code,
      }),
    });

    const data = (await tokenResponse.json()) as {
      access_token?: string;
      error?: string;
      error_description?: string;
    };

    if (!tokenResponse.ok || !data.access_token) {
      console.error('[OAuth2] Gagal menukar token Discord:', data);
      res.status(tokenResponse.status || 502).json({
        error: data.error_description || data.error || 'Gagal menukar OAuth2 code ke Discord.',
      });
      return;
    }

    res.json({ access_token: data.access_token });
  } catch (err) {
    console.error('[OAuth2] Error saat menghubungi Discord API:', err);
    res.status(500).json({ error: 'Terjadi kesalahan saat menghubungi Discord OAuth2 API.' });
  }
});

// Sajikan build produksi client/dist bila tersedia
const clientDistPath = path.resolve(__dirname, '../../client/dist');
if (fs.existsSync(clientDistPath)) {
  app.use(express.static(clientDistPath));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/socket.io')) {
      next();
      return;
    }
    res.sendFile(path.join(clientDistPath, 'index.html'));
  });
}

const httpServer = http.createServer(app);

const io = new Server(httpServer, {
  cors: {
    origin: true,
    methods: ['GET', 'POST'],
    credentials: true,
  },
  path: '/socket.io',
});

io.on('connection', (socket) => {
  socket.on('room:join', (payload: JoinRoomPayload) => {
    if (!payload || typeof payload !== 'object') return;

    const prev = roomManager.leaveRoom(socket.id);
    if (prev) {
      socket.leave(prev.roomId);
      socket.to(prev.roomId).emit('player:left', { playerId: prev.playerId });
      io.to(prev.roomId).emit('room:slots_updated', { occupiedSlots: prev.occupiedSlots });
    }

    const result = roomManager.joinRoom(
      socket.id,
      payload.roomId,
      payload.nickname,
      payload.avatar,
      payload.discordUserId,
      Boolean(payload.autoPickIfTaken)
    );

    if (!result.ok) {
      socket.emit('room:join_error', {
        code: result.code,
        message: result.message,
        occupiedSlots: result.occupiedSlots,
      });
      return;
    }

    const { player, players, occupiedSlots } = result;
    socket.join(player.roomId);

    socket.emit('room:state', {
      selfId: player.id,
      roomId: player.roomId,
      players,
      occupiedSlots,
      weather: roomManager.getRoomWeather(player.roomId),
      cats: roomManager.getRoomCats(player.roomId),
      coLiving: roomManager.getRoomCoLiving(player.roomId),
    });

    socket.to(player.roomId).emit('player:joined', { player });
    io.to(player.roomId).emit('room:slots_updated', { occupiedSlots });
  });

  socket.on('player:move', (payload: MovePayload) => {
    if (!payload || typeof payload !== 'object') return;
    const updated = roomManager.updateMovement(
      socket.id,
      payload.x,
      payload.y,
      payload.direction,
      payload.state,
      payload.sleepBedId
    );
    if (!updated) return;

    socket.to(updated.roomId).emit('player:updated', {
      playerId: updated.id,
      x: updated.x,
      y: updated.y,
      direction: updated.direction,
      state: updated.state,
      sleepBedId: updated.sleepBedId ?? null,
    });
  });

  socket.on('player:avatar', (payload: AvatarUpdatePayload) => {
    if (!payload?.avatar) return;
    const result = roomManager.updateAvatar(socket.id, payload.avatar);
    if (!result) return;

    if (!result.ok) {
      socket.emit('slot:rejected', {
        slot: result.slot,
        ownerNickname: result.ownerNickname,
        message: result.message,
        occupiedSlots: result.occupiedSlots,
      });
      return;
    }

    const { player, slotChanged, occupiedSlots } = result;
    io.to(player.roomId).emit('player:avatar_updated', {
      playerId: player.id,
      avatar: player.avatar,
    });

    if (slotChanged) {
      io.to(player.roomId).emit('room:slots_updated', { occupiedSlots });
      // Spawn ke kamar baru milik slot yang baru dipilih
      io.to(player.roomId).emit('player:updated', {
        playerId: player.id,
        x: player.x,
        y: player.y,
        direction: player.direction,
        state: player.state,
        sleepBedId: null,
        teleported: true,
      });
    }
  });

  socket.on('player:speaking', (payload: SpeakingPayload) => {
    const updated = roomManager.updateSpeaking(socket.id, Boolean(payload?.isSpeaking));
    if (!updated) return;

    socket.to(updated.roomId).emit('player:speaking_updated', {
      playerId: updated.id,
      isSpeaking: updated.isSpeaking,
    });
  });

  socket.on('player:chat', (payload: ChatPayload) => {
    const player = roomManager.getPlayer(socket.id);
    if (!player) return;

    const message =
      typeof payload?.message === 'string'
        ? payload.message.trim().replace(/\s+/g, ' ').slice(0, 90)
        : '';
    if (!message) return;

    io.to(player.roomId).emit('player:chat_message', {
      playerId: player.id,
      nickname: player.nickname,
      message,
      timestamp: Date.now(),
    });
  });

  socket.on('player:emote', (payload: EmotePayload) => {
    const player = roomManager.getPlayer(socket.id);
    if (!player) return;

    const emote = typeof payload?.emote === 'string' ? payload.emote.trim() : '';
    if (!ALLOWED_EMOTES.has(emote)) return;

    io.to(player.roomId).emit('player:emote_triggered', {
      playerId: player.id,
      emote,
      timestamp: Date.now(),
    });
  });

  socket.on('player:interact', (payload: InteractPayload) => {
    const player = roomManager.getPlayer(socket.id);
    if (!player || !payload || !isValidSlot(payload.stationId)) return;

    const message =
      typeof payload.message === 'string'
        ? payload.message.trim().replace(/\s+/g, ' ').slice(0, 90)
        : '';
    if (!message) return;

    const interactState = `interact_${payload.stationId}` as CharacterState;
    const updated = roomManager.updateMovement(
      socket.id,
      typeof payload.x === 'number' ? payload.x : player.x,
      typeof payload.y === 'number' ? payload.y : player.y,
      payload.direction ?? player.direction,
      interactState,
      null
    );
    if (!updated) return;

    // Setelah interaksi sudut jurusan, karakter membawa item jurusan yang bisa diberikan ke teman!
    roomManager.setHeldItem(socket.id, payload.stationId);

    io.to(updated.roomId).emit('player:interaction_triggered', {
      playerId: updated.id,
      stationId: payload.stationId,
      heldItemId: payload.stationId,
      message,
      x: updated.x,
      y: updated.y,
      direction: updated.direction,
      state: updated.state,
      durationMs: 4600,
      timestamp: Date.now(),
    });
  });

  socket.on('player:jump', () => {
    const player = roomManager.getPlayer(socket.id);
    if (!player || player.state === 'sleep') return;
    socket.to(player.roomId).emit('player:jumped', {
      playerId: player.id,
      timestamp: Date.now(),
    });
  });

  socket.on('player:social', (payload: SocialPayload) => {
    const from = roomManager.getPlayer(socket.id);
    if (!from || !payload || !VALID_SOCIAL_KINDS.has(payload.kind)) return;
    const target = roomManager.getRoomPlayer(from.roomId, payload.targetPlayerId);
    if (!target || target.id === from.id) return;

    let itemId = undefined;
    if (payload.kind === 'gift') {
      if (!from.heldItemId) return;
      itemId = from.heldItemId;
      roomManager.setHeldItem(from.id, null);
    }

    io.to(from.roomId).emit('player:social_triggered', {
      kind: payload.kind,
      fromPlayerId: from.id,
      toPlayerId: target.id,
      fromNickname: from.nickname,
      toNickname: target.nickname,
      itemId,
      timestamp: Date.now(),
    });
  });

  socket.on('cat:pet', (payload: CatPetPayload) => {
    const player = roomManager.getPlayer(socket.id);
    if (!player || !payload || (payload.catId !== 'mochi' && payload.catId !== 'oreo')) return;
    const cat = roomManager.petCat(player.roomId, payload.catId);
    if (!cat) return;

    io.to(player.roomId).emit('cat:petted', {
      catId: cat.id,
      playerId: player.id,
      nickname: player.nickname,
      x: cat.x,
      y: cat.y,
      timestamp: Date.now(),
    });
    io.to(player.roomId).emit('cats:updated', {
      cats: roomManager.getRoomCats(player.roomId),
    });
  });

  socket.on('room:weather', (payload: WeatherPayload) => {
    const player = roomManager.getPlayer(socket.id);
    if (!player || !payload) return;
    const nextWeather = roomManager.setRoomWeather(
      player.roomId,
      payload.weather === 'rain' ? 'rain' : 'clear'
    );
    io.to(player.roomId).emit('room:weather_updated', {
      weather: nextWeather,
      byNickname: player.nickname,
    });
  });

  socket.on('player:stats', (payload: PlayerStatsPayload) => {
    if (!payload || typeof payload !== 'object') return;
    const updated = roomManager.updateStats(socket.id, payload.hunger, payload.hygiene);
    if (!updated) return;
    socket.to(updated.roomId).emit('player:stats_updated', {
      playerId: updated.id,
      hunger: updated.hunger,
      hygiene: updated.hygiene,
    });
  });

  socket.on('garden:plant', (payload: GardenPlantPayload) => {
    if (!payload || typeof payload.plotId !== 'number') return;
    const res = roomManager.plantPlot(socket.id, payload.plotId, payload.crop);
    if (!res) return;
    io.to(res.roomId).emit('coliving:updated', {
      coLiving: res.coLiving,
      notice: res.notice,
    });
  });

  socket.on('garden:water', (payload: GardenPlotPayload) => {
    if (!payload || typeof payload.plotId !== 'number') return;
    const res = roomManager.waterPlot(socket.id, payload.plotId);
    if (!res) return;
    io.to(res.roomId).emit('coliving:updated', {
      coLiving: res.coLiving,
      notice: res.notice,
    });
  });

  socket.on('garden:harvest', (payload: GardenPlotPayload) => {
    if (!payload || typeof payload.plotId !== 'number') return;
    const res = roomManager.harvestPlot(socket.id, payload.plotId);
    if (!res) return;
    io.to(res.roomId).emit('coliving:updated', {
      coLiving: res.coLiving,
      notice: res.notice,
    });
  });

  socket.on('coop:feed', () => {
    const player = roomManager.getPlayer(socket.id);
    const res = roomManager.feedCoop(socket.id);
    if (!player || !res) return;
    io.to(res.roomId).emit('coop:fed', {
      playerId: player.id,
      nickname: player.nickname,
      timestamp: Date.now(),
    });
    io.to(res.roomId).emit('coliving:updated', {
      coLiving: res.coLiving,
      notice: res.notice,
    });
  });

  socket.on('coop:collect', () => {
    const res = roomManager.collectEggs(socket.id);
    if (!res) return;
    io.to(res.roomId).emit('coliving:updated', {
      coLiving: res.coLiving,
      notice: res.notice,
    });
  });

  socket.on('fish:reel', () => {
    const res = roomManager.rollFishCatch(socket.id);
    if (!res) return;
    io.to(res.roomId).emit('fish:caught', {
      playerId: res.player.id,
      nickname: res.player.nickname,
      catchId: res.catchId,
      label: res.label,
      icon: res.icon,
      isBoot: res.isBoot,
      timestamp: Date.now(),
    });
    io.to(res.roomId).emit('coliving:updated', {
      coLiving: res.coLiving,
      notice: res.notice,
    });
  });

  socket.on('kitchen:cook', (payload: KitchenCookPayload) => {
    if (!payload || typeof payload.recipeId !== 'string') return;
    const res = roomManager.cookRecipe(socket.id, payload.recipeId, Boolean(payload.eatImmediately));
    if (!res) return;

    if (res.eatImmediately) {
      io.to(res.roomId).emit('player:stats_updated', {
        playerId: res.player.id,
        hunger: res.player.hunger,
        hygiene: res.player.hygiene,
      });
    }
    io.to(res.roomId).emit('kitchen:cooked', {
      playerId: res.player.id,
      nickname: res.player.nickname,
      recipeId: res.recipe.id,
      recipeName: res.recipe.name,
      icon: res.recipe.icon,
      eatImmediately: res.eatImmediately,
      hungerRestore: res.recipe.hungerRestore,
      timestamp: Date.now(),
    });
    io.to(res.roomId).emit('coliving:updated', {
      coLiving: res.coLiving,
      notice: res.notice,
    });
  });

  socket.on('fridge:eat', (payload: FridgeEatPayload) => {
    if (!payload || typeof payload.dishUid !== 'string') return;
    const res = roomManager.eatFridgeDish(socket.id, payload.dishUid);
    if (!res) return;

    io.to(res.roomId).emit('player:stats_updated', {
      playerId: res.player.id,
      hunger: res.player.hunger,
      hygiene: res.player.hygiene,
    });
    io.to(res.roomId).emit('player:ate', {
      playerId: res.player.id,
      nickname: res.player.nickname,
      recipeId: res.recipe.id,
      recipeName: res.recipe.name,
      icon: res.recipe.icon,
      cookedBy: res.cookedBy,
      hungerRestore: res.recipe.hungerRestore,
      timestamp: Date.now(),
    });
    io.to(res.roomId).emit('coliving:updated', {
      coLiving: res.coLiving,
      notice: res.notice,
    });
  });

  socket.on('disconnect', () => {
    const left = roomManager.leaveRoom(socket.id);
    if (left) {
      socket.to(left.roomId).emit('player:left', { playerId: left.playerId });
      io.to(left.roomId).emit('room:slots_updated', { occupiedSlots: left.occupiedSlots });
    }
  });
});

// Loop AI Kucing Apartemen + Ayam Ternak + Telur + Restock Bahan Pokok setiap 4.5 detik
setInterval(() => {
  const updates = roomManager.tickAllRoomCats();
  for (const u of updates) {
    io.to(u.roomId).emit('cats:updated', { cats: u.cats });
  }
  const coUpdates = roomManager.tickAllRoomCoLiving();
  for (const cu of coUpdates) {
    io.to(cu.roomId).emit('coliving:updated', { coLiving: cu.coLiving });
  }
}, 4500);

httpServer.listen(PORT, '0.0.0.0', () => {
  console.log(`[Basecamp Server] Berjalan di http://0.0.0.0:${PORT}`);
});

import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import express from 'express';
import cors from 'cors';
import { Server } from 'socket.io';
import {
  isValidSlot,
  RoomManager,
  sanitizeRoomId,
  VALID_BAND_INSTRUMENTS,
  VALID_SOCIAL_KINDS,
} from './rooms.js';
import type {
  AdminKickPayload,
  AdminToggleNightMarketPayload,
  AquariumAddFishPayload,
  AquariumRemoveFishPayload,
  AvatarUpdatePayload,
  BbqGrillPayload,
  BeachBoatMovePayload,
  CatPetPayload,
  CaveDiscoverPayload,
  CharacterState,
  ChatPayload,
  ClawGrabPayload,
  EmotePayload,
  ForestForagePayload,
  FridgeEatPayload,
  FridgeTransferPayload,
  GardenPlantPayload,
  GardenPlotPayload,
  GarticGuessPayload,
  HideSeekCatchPayload,
  HideSeekStartPayload,
  InteractPayload,
  InventoryHoldPayload,
  InventoryItemQtyPayload,
  JoinRoomPayload,
  KitchenCookPayload,
  MadingAddPayload,
  MadingDeletePayload,
  MovePayload,
  MusicNotePayload,
  NightMarketBuySnackPayload,
  NightMarketBuyToyPayload,
  OutdoorEffectUsePayload,
  PhotoFramePayload,
  PlayerFeedPayload,
  PlayerGiftItemPayload,
  PlayerStatsPayload,
  PomodoroActionPayload,
  RaceCancelPayload,
  RaceFinishPayload,
  RaceStartPayload,
  RingTossThrowPayload,
  RoomSetDecorPayload,
  RpsChallengePayload,
  RpsPickPayload,
  RpsRespondPayload,
  ShopBuyDecorPayload,
  ShopBuyGroceryPayload,
  ShopSellPayload,
  SocialPayload,
  SpeakingPayload,
  TableEatPayload,
  TablePlacePayload,
  WeatherPayload,
  WheelUpdatePayload,
  WhiteboardStrokePayload,
  WordChainStartPayload,
  WordChainSubmitPayload,
  WorldZoneId,
  ZoneTravelPayload,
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
app.use(express.json({ limit: '3mb' }));

interface StoredTempPhoto {
  id: string;
  mime: string;
  buffer: Buffer;
  takenBy: string;
  gameDay: number;
  createdAt: number;
}
const tempPhotoVault = new Map<string, StoredTempPhoto>();
const tempPhotoOrder: string[] = [];

function escapeHtmlServer(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

const roomManager = new RoomManager();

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

app.get('/api/rooms/:roomId/slots', (req, res) => {
  const roomId = sanitizeRoomId(req.params.roomId);
  res.json({
    roomId,
    occupiedSlots: roomManager.getOccupiedSlots(roomId),
  });
});

app.post('/api/photos', (req, res) => {
  const dataUrl = typeof req.body?.dataUrl === 'string' ? req.body.dataUrl : '';
  const match = dataUrl.match(/^data:(image\/(?:png|jpeg));base64,([A-Za-z0-9+/=]+)$/);
  if (!match || match[2].length > 2_000_000) {
    res.status(400).json({ error: 'Format foto harus PNG/JPEG dan maksimal ~1.5 MB.' });
    return;
  }
  const mime = match[1];
  const ext = mime === 'image/jpeg' ? 'jpg' : 'png';
  const id = `ph_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  const entry: StoredTempPhoto = {
    id,
    mime,
    buffer: Buffer.from(match[2], 'base64'),
    takenBy: typeof req.body?.takenBy === 'string' ? req.body.takenBy.slice(0, 32) : 'Penghuni',
    gameDay: typeof req.body?.gameDay === 'number' ? Math.max(1, Math.floor(req.body.gameDay)) : 1,
    createdAt: Date.now(),
  };
  tempPhotoVault.set(id, entry);
  tempPhotoOrder.unshift(id);
  while (tempPhotoOrder.length > 25) {
    const oldId = tempPhotoOrder.pop();
    if (oldId) tempPhotoVault.delete(oldId);
  }
  const origin = `${req.protocol}://${req.get('host')}`;
  res.json({
    id,
    pageUrl: `${origin}/api/photos/${id}`,
    imageUrl: `${origin}/api/photos/${id}.${ext}`,
    downloadUrl: `${origin}/api/photos/${id}.${ext}?dl=1`,
  });
});

app.get('/api/photos/:photoFile', (req, res) => {
  const raw = String(req.params.photoFile || '');
  const imgMatch = raw.match(/^([a-z0-9_-]{6,32})\.(png|jpg|jpeg)$/i);
  if (imgMatch) {
    const photo = tempPhotoVault.get(imgMatch[1]);
    if (!photo) {
      res.status(404).send('Foto tidak ditemukan atau sudah kedaluwarsa.');
      return;
    }
    const ext = photo.mime === 'image/jpeg' ? 'jpg' : 'png';
    res.setHeader('Content-Type', photo.mime);
    res.setHeader('Cache-Control', 'public, max-age=86400');
    if (req.query.dl === '1') {
      res.setHeader('Content-Disposition', `attachment; filename="apartemen-hari-${photo.gameDay}-${photo.id}.${ext}"`);
    } else {
      res.setHeader('Content-Disposition', 'inline');
    }
    res.send(photo.buffer);
    return;
  }
  const photo = tempPhotoVault.get(raw);
  if (!photo) {
    res.status(404).send('Foto tidak ditemukan atau sudah kedaluwarsa.');
    return;
  }
  const ext = photo.mime === 'image/jpeg' ? 'jpg' : 'png';
  const safeBy = escapeHtmlServer(photo.takenBy);
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.send(`<!doctype html><html lang="id"><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/><title>Foto Apartemen — Hari ${photo.gameDay}</title><style>*{box-sizing:border-box}body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;padding:18px;background:#120f1c;color:#f8fafc;font-family:system-ui,sans-serif}.card{width:100%;max-width:720px;background:#1e1930;border:2px solid #3c3259;border-radius:16px;padding:18px}.frame{background:#0f0c18;border:2px solid #352b50;border-radius:12px;padding:8px;text-align:center}img{max-width:100%;height:auto;display:block;margin:0 auto;border-radius:8px;image-rendering:pixelated}.actions{display:flex;flex-wrap:wrap;gap:10px;margin-top:14px}.btn{flex:1;min-width:160px;display:inline-flex;align-items:center;justify-content:center;gap:8px;padding:12px 16px;border-radius:10px;font-weight:700;font-size:14px;text-decoration:none;border:none;cursor:pointer}.btn-primary{background:#22c55e;color:#052e16}</style></head><body><div class="card"><h1>📸 Hasil Foto Apartemen Tongkrongan</h1><p>Dipotret oleh <strong>${safeBy}</strong> • Hari ke-${photo.gameDay}</p><div class="frame"><img src="/api/photos/${photo.id}.${ext}" alt="Foto Apartemen"/></div><div class="actions"><a class="btn btn-primary" href="/api/photos/${photo.id}.${ext}?dl=1" download="apartemen-hari-${photo.gameDay}-${photo.id}.${ext}">⬇️ Download PNG ke Perangkat</a></div></div></body></html>`);
});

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

function emitToSameZone(
  roomId: string,
  zoneId: WorldZoneId,
  event: string,
  data: unknown,
  excludeSocketId?: string
): void {
  const peers = roomManager.getPlayersInZone(roomId, zoneId);
  for (const peer of peers) {
    if (excludeSocketId && peer.id === excludeSocketId) continue;
    io.to(peer.id).emit(event, data);
  }
}

io.on('connection', (socket) => {
  socket.on('room:join', (payload: JoinRoomPayload) => {
    if (!payload || typeof payload !== 'object') return;

    const prev = roomManager.leaveRoom(socket.id);
    if (prev) {
      socket.leave(prev.roomId);
      socket.to(prev.roomId).emit('player:left', { playerId: prev.playerId });
      io.to(prev.roomId).emit('room:slots_updated', { occupiedSlots: prev.occupiedSlots });
      io.to(prev.roomId).emit('sleep:vote_status', prev.sleepVote);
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

    const {
      player,
      players,
      occupiedSlots,
      inventory,
      clock,
      sleepVote,
      isOwnerAdmin,
      joinNotice,
      replacedSocketIds,
      reclaimed,
    } = result;

    for (const oldSid of replacedSocketIds) {
      const oldSock = io.sockets.sockets.get(oldSid);
      if (oldSock) {
        oldSock.emit('session:replaced', {
          message: 'Sesi lamamu digantikan karena kamu masuk dari perangkat atau tab baru.',
        });
        oldSock.leave(player.roomId);
        setTimeout(() => oldSock.disconnect(true), 60);
      }
      io.to(player.roomId).emit('player:left', { playerId: oldSid });
    }

    if (reclaimed) {
      if (reclaimed.kind === 'kicked') {
        const ks = io.sockets.sockets.get(reclaimed.playerId);
        if (ks) {
          ks.emit('admin:kicked', { message: reclaimed.notice });
          ks.leave(player.roomId);
          setTimeout(() => ks.disconnect(true), 60);
        }
        io.to(player.roomId).emit('player:left', { playerId: reclaimed.playerId });
      } else {
        const mp = reclaimed.player;
        io.to(player.roomId).emit('player:avatar_updated', {
          playerId: mp.id,
          avatar: mp.avatar,
          level: mp.level,
          exp: mp.exp,
          coins: mp.coins,
        });
        io.to(mp.id).emit('inventory:updated', { inventory: reclaimed.inventory });
        io.to(player.roomId).emit('player:stats_updated', {
          playerId: mp.id,
          hunger: mp.hunger,
          hygiene: mp.hygiene,
        });
        io.to(player.roomId).emit('player:held_updated', { playerId: mp.id, heldItem: null });
        io.to(player.roomId).emit('player:zone_changed', {
          playerId: mp.id,
          nickname: mp.nickname,
          zoneId: mp.zoneId,
          x: mp.x,
          y: mp.y,
          direction: mp.direction,
        });
        io.to(player.roomId).emit('player:updated', {
          playerId: mp.id,
          x: mp.x,
          y: mp.y,
          direction: mp.direction,
          state: mp.state,
          sleepBedId: null,
          seatId: null,
          teleported: true,
        });
      }
      io.to(player.roomId).emit('coliving:updated', {
        coLiving: roomManager.getRoomCoLiving(player.roomId),
        notice: reclaimed.notice,
      });
    }

    socket.join(player.roomId);

    socket.emit('room:state', {
      selfId: player.id,
      roomId: player.roomId,
      players,
      occupiedSlots,
      isOwnerAdmin,
      joinNotice,
      weather: roomManager.getRoomWeather(player.roomId),
      cats: roomManager.getRoomCats(player.roomId),
      coLiving: roomManager.getRoomCoLiving(player.roomId),
      social: roomManager.getRoomSocial(player.roomId),
      economy: roomManager.getRoomEconomy(player.roomId),
      nature: roomManager.getRoomNature(player.roomId),
      special: roomManager.getRoomSpecial(player.roomId),
      minigames: roomManager.getRoomMinigames(player.roomId),
      inventory,
      clock,
      sleepVote,
    });

    socket.to(player.roomId).emit('player:joined', { player });
    io.to(player.roomId).emit('room:slots_updated', { occupiedSlots });
    io.to(player.roomId).emit('sleep:vote_status', sleepVote);
  });

  socket.on('player:move', (payload: MovePayload) => {
    if (!payload || typeof payload !== 'object') return;
    const res = roomManager.updateMovement(
      socket.id,
      payload.x,
      payload.y,
      payload.direction,
      payload.state,
      payload.sleepBedId,
      payload.seatId,
      payload.fishingBobber,
      payload.onScooter,
      payload.sparkleTrail
    );
    if (!res) return;
    const { player: updated, sleepChanged, sleepVote } = res;

    emitToSameZone(
      updated.roomId,
      updated.zoneId,
      'player:updated',
      {
        playerId: updated.id,
        x: updated.x,
        y: updated.y,
        direction: updated.direction,
        state: updated.state,
        sleepBedId: updated.sleepBedId ?? null,
        seatId: updated.seatId ?? null,
        fishingBobber: updated.fishingBobber ?? null,
        onScooter: Boolean(updated.onScooter),
        sparkleTrail: Boolean(updated.sparkleTrail),
      },
      socket.id
    );

    if (sleepChanged) {
      io.to(updated.roomId).emit('sleep:vote_status', sleepVote);
    }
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

    const { player, slotChanged, occupiedSlots, inventory, reclaimed } = result;
    if (reclaimed) {
      if (reclaimed.kind === 'kicked') {
        const ks = io.sockets.sockets.get(reclaimed.playerId);
        if (ks) {
          ks.emit('admin:kicked', { message: reclaimed.notice });
          ks.leave(player.roomId);
          setTimeout(() => ks.disconnect(true), 60);
        }
        io.to(player.roomId).emit('player:left', { playerId: reclaimed.playerId });
      } else {
        const mp = reclaimed.player;
        io.to(player.roomId).emit('player:avatar_updated', {
          playerId: mp.id,
          avatar: mp.avatar,
          level: mp.level,
          exp: mp.exp,
          coins: mp.coins,
        });
        io.to(mp.id).emit('inventory:updated', { inventory: reclaimed.inventory });
        io.to(player.roomId).emit('player:stats_updated', {
          playerId: mp.id,
          hunger: mp.hunger,
          hygiene: mp.hygiene,
        });
        io.to(player.roomId).emit('player:held_updated', { playerId: mp.id, heldItem: null });
        io.to(player.roomId).emit('player:zone_changed', {
          playerId: mp.id,
          nickname: mp.nickname,
          zoneId: mp.zoneId,
          x: mp.x,
          y: mp.y,
          direction: mp.direction,
        });
        io.to(player.roomId).emit('player:updated', {
          playerId: mp.id,
          x: mp.x,
          y: mp.y,
          direction: mp.direction,
          state: mp.state,
          sleepBedId: null,
          seatId: null,
          teleported: true,
        });
      }
      io.to(player.roomId).emit('coliving:updated', {
        coLiving: roomManager.getRoomCoLiving(player.roomId),
        notice: reclaimed.notice,
      });
    }
    io.to(player.roomId).emit('player:avatar_updated', {
      playerId: player.id,
      avatar: player.avatar,
      level: player.level,
      exp: player.exp,
      coins: player.coins,
    });

    if (slotChanged) {
      socket.emit('inventory:updated', { inventory });
      io.to(player.roomId).emit('player:stats_updated', {
        playerId: player.id,
        hunger: player.hunger,
        hygiene: player.hygiene,
      });
      io.to(player.roomId).emit('room:slots_updated', { occupiedSlots });
      io.to(player.roomId).emit('player:held_updated', {
        playerId: player.id,
        heldItem: player.heldItem ?? null,
      });
      io.to(player.roomId).emit('player:zone_changed', {
        playerId: player.id,
        nickname: player.nickname,
        zoneId: player.zoneId,
        x: player.x,
        y: player.y,
        direction: player.direction,
      });
      io.to(player.roomId).emit('player:updated', {
        playerId: player.id,
        x: player.x,
        y: player.y,
        direction: player.direction,
        state: player.state,
        sleepBedId: null,
        seatId: null,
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

    // Intercept otomatis jika sedang main Tebak Gambar (Gartic Mini) dan jawabannya cocok!
    const garticRes = roomManager.submitGarticGuess(socket.id, message, true);
    if (garticRes) {
      if (garticRes.matched) {
        io.to(garticRes.roomId).emit('minigames:updated', {
          minigames: garticRes.minigames,
          notice: garticRes.notice,
        });
        io.to(garticRes.roomId).emit('economy:updated', { economy: garticRes.economy });
        for (const aw of garticRes.expAwards) {
          io.to(garticRes.roomId).emit('player:exp_gained', aw);
        }
      }
      // Jangan bocorkan pesan yang cocok kata rahasia ke chat publik!
      return;
    }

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
    const moved = roomManager.updateMovement(
      socket.id,
      typeof payload.x === 'number' ? payload.x : player.x,
      typeof payload.y === 'number' ? payload.y : player.y,
      payload.direction ?? player.direction,
      interactState,
      null,
      null
    );
    if (!moved) return;

    const award = roomManager.awardInteractStation(socket.id, payload.stationId);
    const updated = moved.player;

    emitToSameZone(updated.roomId, updated.zoneId, 'player:interaction_triggered', {
      playerId: updated.id,
      stationId: payload.stationId,
      heldItemId: updated.heldItemId ?? undefined,
      heldItem: updated.heldItem ?? null,
      message,
      x: updated.x,
      y: updated.y,
      direction: updated.direction,
      state: updated.state,
      durationMs: 4600,
      timestamp: Date.now(),
    });

    if (award) {
      socket.emit('inventory:updated', { inventory: award.inventory });
      if (award.bagFull) {
        socket.emit('inventory:full', { message: 'Tas penuh! Simpan barang ke Kulkas Bersama dulu.' });
      }
      if (award.expAward) {
        io.to(updated.roomId).emit('player:exp_gained', award.expAward);
      }
    }
  });

  socket.on('player:jump', () => {
    const player = roomManager.getPlayer(socket.id);
    if (!player || player.state === 'sleep') return;
    emitToSameZone(
      player.roomId,
      player.zoneId,
      'player:jumped',
      {
        playerId: player.id,
        timestamp: Date.now(),
      },
      socket.id
    );
  });

  socket.on('player:social', (payload: SocialPayload) => {
    const from = roomManager.getPlayer(socket.id);
    if (!from || !payload || !VALID_SOCIAL_KINDS.has(payload.kind)) return;
    const target = roomManager.getRoomPlayer(from.roomId, payload.targetPlayerId);
    if (!target || target.id === from.id || target.zoneId !== from.zoneId) return;

    emitToSameZone(from.roomId, from.zoneId, 'player:social_triggered', {
      kind: payload.kind,
      fromPlayerId: from.id,
      toPlayerId: target.id,
      fromNickname: from.nickname,
      toNickname: target.nickname,
      timestamp: Date.now(),
    });
  });

  // Beri Item dari Tas Pribadi -> Tas Pribadi Teman
  socket.on('player:give_item', (payload: PlayerGiftItemPayload) => {
    if (!payload) return;
    const res = roomManager.giveItemToPlayer(socket.id, payload.targetPlayerId, payload.itemId);
    if (!res) return;
    if (!res.ok) {
      socket.emit('inventory:full', { message: res.message });
      return;
    }

    socket.emit('inventory:updated', { inventory: res.fromInventory });
    io.to(res.target.id).emit('inventory:updated', { inventory: res.targetInventory });
    io.to(res.roomId).emit('player:held_updated', {
      playerId: res.from.id,
      heldItem: res.from.heldItem ?? null,
    });
    emitToSameZone(res.roomId, res.from.zoneId, 'player:item_gifted', {
      fromPlayerId: res.from.id,
      toPlayerId: res.target.id,
      fromNickname: res.from.nickname,
      toNickname: res.target.nickname,
      itemId: res.item.id,
      itemName: res.item.name,
      icon: res.item.icon,
      timestamp: Date.now(),
    });
    if (res.expAward) {
      io.to(res.roomId).emit('player:exp_gained', res.expAward);
    }
  });

  // Suapi / Beri Makan Langsung ke Teman
  socket.on('player:feed_player', (payload: PlayerFeedPayload) => {
    if (!payload) return;
    const res = roomManager.feedPlayer(socket.id, payload.targetPlayerId, payload.itemId);
    if (!res) return;

    socket.emit('inventory:updated', { inventory: res.fromInventory });
    io.to(res.roomId).emit('player:held_updated', {
      playerId: res.from.id,
      heldItem: res.from.heldItem ?? null,
    });
    io.to(res.roomId).emit('player:stats_updated', {
      playerId: res.target.id,
      hunger: res.target.hunger,
      hygiene: res.target.hygiene,
    });
    emitToSameZone(res.roomId, res.from.zoneId, 'player:fed_friend', {
      fromPlayerId: res.from.id,
      toPlayerId: res.target.id,
      fromNickname: res.from.nickname,
      toNickname: res.target.nickname,
      itemId: res.item.id,
      itemName: res.item.name,
      icon: res.item.icon,
      hungerRestore: res.hungerRestore,
      isRawFish: res.isRawFish,
      timestamp: Date.now(),
    });
    if (res.expAward) {
      io.to(res.roomId).emit('player:exp_gained', res.expAward);
    }
  });

  // Hak Admin Eksklusif [ILKOM 1]: Kick Pemain
  socket.on('admin:kick', (payload: AdminKickPayload) => {
    if (!payload || typeof payload.targetPlayerId !== 'string') return;
    const res = roomManager.adminKickPlayer(socket.id, payload.targetPlayerId);
    if (!res.ok) {
      socket.emit('admin:error', { message: res.message });
      return;
    }

    const targetSock = io.sockets.sockets.get(res.targetId);
    if (targetSock) {
      targetSock.emit('admin:kicked', {
        message: 'Kamu telah dikeluarkan dari apartemen oleh Admin [ILKOM 1].',
      });
      targetSock.leave(res.roomId);
      setTimeout(() => targetSock.disconnect(true), 80);
    }

    io.to(res.roomId).emit('player:left', { playerId: res.targetId });
    io.to(res.roomId).emit('room:slots_updated', { occupiedSlots: res.occupiedSlots });
    io.to(res.roomId).emit('sleep:vote_status', res.sleepVote);
    io.to(res.roomId).emit('coliving:updated', {
      coLiving: roomManager.getRoomCoLiving(res.roomId),
      notice: `👑 ${res.targetNickname} dikeluarkan dari ruangan oleh Admin.`,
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

  // Kebun Bersama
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
    io.to(res.roomId).emit('player:exp_gained', res.expAward);
  });

  socket.on('garden:harvest', (payload: GardenPlotPayload) => {
    if (!payload || typeof payload.plotId !== 'number') return;
    const res = roomManager.harvestPlot(socket.id, payload.plotId);
    if (!res) return;
    if (!res.ok) {
      socket.emit('inventory:full', { message: res.message });
      return;
    }
    socket.emit('inventory:updated', { inventory: res.inventory, floatText: res.floatText });
    io.to(res.roomId).emit('coliving:updated', {
      coLiving: res.coLiving,
      notice: res.notice,
    });
    io.to(res.roomId).emit('player:exp_gained', res.expAward);
  });

  // Kandang Ternak Ayam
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
    io.to(res.roomId).emit('player:exp_gained', res.expAward);
  });

  socket.on('coop:collect', () => {
    const res = roomManager.collectEggs(socket.id);
    if (!res) return;
    if (!res.ok) {
      socket.emit('inventory:full', { message: res.message });
      return;
    }
    socket.emit('inventory:updated', { inventory: res.inventory, floatText: res.floatText });
    io.to(res.roomId).emit('coliving:updated', {
      coLiving: res.coLiving,
      notice: res.notice,
    });
    io.to(res.roomId).emit('player:exp_gained', res.expAward);
  });

  // Kolam Ikan (Masuk Tas Pribadi + Rekor Berat!)
  socket.on('fish:reel', () => {
    const res = roomManager.rollFishCatch(socket.id);
    if (!res) return;
    if (!res.ok) {
      socket.emit('inventory:full', { message: res.message });
      return;
    }
    socket.emit('inventory:updated', { inventory: res.inventory, floatText: res.floatText });
    io.to(res.roomId).emit('fish:caught', {
      playerId: res.player.id,
      nickname: res.player.nickname,
      catchId: res.catchId,
      label: res.label,
      icon: res.icon,
      weightKg: res.weightKg,
      isBoot: res.isBoot,
      brokeRecord: res.brokeRecord,
      timestamp: Date.now(),
    });
    io.to(res.roomId).emit('coliving:updated', {
      coLiving: res.coLiving,
      notice: res.notice,
    });
    if (res.expAward) {
      io.to(res.roomId).emit('player:exp_gained', res.expAward);
    }
  });

  // Kompor Masak (Tas dulu + Kulkas -> Hasil masuk Tas Pribadi!)
  socket.on('kitchen:cook', (payload: KitchenCookPayload) => {
    if (!payload || typeof payload.recipeId !== 'string') return;
    const res = roomManager.cookRecipe(socket.id, payload.recipeId);
    if (!res) return;
    if (!res.ok) {
      socket.emit('inventory:full', { message: res.message });
      return;
    }
    socket.emit('inventory:updated', { inventory: res.inventory, floatText: res.floatText });
    io.to(res.roomId).emit('player:held_updated', {
      playerId: res.player.id,
      heldItem: res.player.heldItem ?? null,
    });
    io.to(res.roomId).emit('kitchen:cooked', {
      playerId: res.player.id,
      nickname: res.player.nickname,
      recipeId: res.recipe.id,
      recipeName: res.recipe.name,
      icon: res.recipe.icon,
      eatImmediately: false,
      hungerRestore: res.recipe.hungerRestore,
      timestamp: Date.now(),
    });
    io.to(res.roomId).emit('coliving:updated', {
      coLiving: res.coLiving,
      notice: res.notice,
    });
    io.to(res.roomId).emit('player:exp_gained', res.expAward);
  });

  // Inventory Pribadi: Pegang, Makan, Buang
  socket.on('inventory:hold', (payload: InventoryHoldPayload) => {
    if (!payload) return;
    const res = roomManager.holdInventoryItem(socket.id, payload.itemId ?? null);
    if (!res) return;
    io.to(res.roomId).emit('player:held_updated', {
      playerId: res.player.id,
      heldItem: res.player.heldItem ?? null,
    });
  });

  socket.on('inventory:eat', (payload: InventoryItemQtyPayload) => {
    if (!payload) return;
    const res = roomManager.eatInventoryItem(socket.id, payload.itemId);
    if (!res) return;
    socket.emit('inventory:updated', { inventory: res.inventory });
    io.to(res.roomId).emit('player:held_updated', {
      playerId: res.player.id,
      heldItem: res.player.heldItem ?? null,
    });
    io.to(res.roomId).emit('player:stats_updated', {
      playerId: res.player.id,
      hunger: res.player.hunger,
      hygiene: res.player.hygiene,
    });
    io.to(res.roomId).emit('player:ate', {
      playerId: res.player.id,
      nickname: res.player.nickname,
      recipeId: res.item.id,
      recipeName: res.item.name,
      icon: res.item.icon,
      cookedBy: res.player.nickname,
      hungerRestore: res.item.hungerRestore ?? 20,
      timestamp: Date.now(),
    });
  });

  socket.on('inventory:discard', (payload: InventoryItemQtyPayload) => {
    if (!payload) return;
    const res = roomManager.discardInventoryItem(socket.id, payload.itemId, payload.qty ?? 1);
    if (!res) return;
    socket.emit('inventory:updated', { inventory: res.inventory });
    io.to(res.roomId).emit('player:held_updated', {
      playerId: res.player.id,
      heldItem: res.player.heldItem ?? null,
    });
  });

  // Transfer Kulkas 2 Arah + Makan dari Kulkas
  socket.on('fridge:deposit', (payload: FridgeTransferPayload) => {
    if (!payload) return;
    const res = roomManager.fridgeDeposit(socket.id, payload.itemId, payload.qty ?? 1, Boolean(payload.all));
    if (!res) return;
    socket.emit('inventory:updated', { inventory: res.inventory });
    io.to(res.roomId).emit('player:held_updated', {
      playerId: res.player.id,
      heldItem: res.player.heldItem ?? null,
    });
    io.to(res.roomId).emit('coliving:updated', { coLiving: res.coLiving });
  });

  socket.on('fridge:deposit_raw', () => {
    const res = roomManager.fridgeDepositAllRaw(socket.id);
    if (!res) return;
    socket.emit('inventory:updated', { inventory: res.inventory });
    io.to(res.roomId).emit('player:held_updated', {
      playerId: res.player.id,
      heldItem: res.player.heldItem ?? null,
    });
    io.to(res.roomId).emit('coliving:updated', {
      coLiving: res.coLiving,
      notice: res.notice,
    });
  });

  socket.on('fridge:withdraw', (payload: FridgeTransferPayload) => {
    if (!payload) return;
    const res = roomManager.fridgeWithdraw(socket.id, payload.itemId, payload.qty ?? 1, Boolean(payload.all));
    if (!res) return;
    if (!res.ok) {
      socket.emit('inventory:full', { message: res.message });
      return;
    }
    socket.emit('inventory:updated', { inventory: res.inventory });
    io.to(res.roomId).emit('coliving:updated', { coLiving: res.coLiving });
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

  // Meja Makan 8 Slot Piring & Wastafel Dapur
  socket.on('table:place', (payload: TablePlacePayload) => {
    if (!payload) return;
    const res = roomManager.placeDishOnTable(
      socket.id,
      payload.recipeId,
      Boolean(payload.fromFridge),
      payload.dishUid
    );
    if (!res) return;
    if (!res.ok) {
      socket.emit('inventory:full', { message: res.message });
      return;
    }
    socket.emit('inventory:updated', { inventory: res.inventory });
    io.to(res.roomId).emit('player:held_updated', {
      playerId: res.player.id,
      heldItem: res.player.heldItem ?? null,
    });
    io.to(res.roomId).emit('table:dish_placed', {
      playerId: res.player.id,
      slotIndex: res.slotIndex,
      recipeId: res.recipe.id,
      timestamp: Date.now(),
    });
    io.to(res.roomId).emit('coliving:updated', {
      coLiving: res.coLiving,
      notice: res.notice,
    });
  });

  socket.on('table:eat', (payload?: TableEatPayload) => {
    const res = roomManager.eatFromTable(socket.id, payload?.slotIndex);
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

  socket.on('sink:wash', () => {
    const res = roomManager.washAtSink(socket.id);
    if (!res) return;
    io.to(res.roomId).emit('player:stats_updated', {
      playerId: res.player.id,
      hunger: res.player.hunger,
      hygiene: res.player.hygiene,
    });
    io.to(res.roomId).emit('coliving:updated', {
      coLiving: res.coLiving,
      notice: res.notice,
    });
  });

  // =========================================================================
  // MULTI-ZONA DUNIA + ROOFTOP (POMODORO, TELESCOPE, BBQ) + SOSIAL LOUNGE
  // =========================================================================
  socket.on('zone:travel', (payload: ZoneTravelPayload) => {
    if (!payload) return;
    const res = roomManager.travelZone(socket.id, payload.targetZoneId, payload.targetPlayerId);
    if (!res) {
      if (payload.targetZoneId === 'night_market') {
        socket.emit('inventory:full', { message: '🏮 Pasar Malam buka pukul 19:00 – 03:00!' });
      } else if (payload.targetZoneId === 'crystal_cave') {
        socket.emit('inventory:full', {
          message: '💎 Gua Kristal Rahasia belum ditemukan! Cari lewat Pantai atau Hutan!',
        });
      }
      return;
    }
    io.to(res.roomId).emit('player:zone_changed', {
      playerId: res.player.id,
      nickname: res.player.nickname,
      zoneId: res.player.zoneId,
      fromZoneId: res.fromZoneId,
      x: res.player.x,
      y: res.player.y,
      direction: res.player.direction,
    });
    if (res.fromZoneId === 'beach') {
      io.to(res.roomId).emit('nature:updated', { nature: roomManager.getRoomNature(res.roomId) });
    }
    if (res.sleepChanged) {
      io.to(res.roomId).emit('sleep:vote_status', res.sleepVote);
    }
  });

  socket.on('pomodoro:action', (payload: PomodoroActionPayload) => {
    if (!payload) return;
    const res = roomManager.handlePomodoro(socket.id, payload.action, payload.minutes);
    if (!res) return;
    io.to(res.roomId).emit('social:updated', { social: res.social, notice: res.notice });
  });

  socket.on('telescope:observe', () => {
    const res = roomManager.observeTelescope(socket.id);
    if (!res) return;
    if (res.expAward) {
      io.to(res.roomId).emit('player:exp_gained', res.expAward);
    }
  });

  socket.on('bbq:grill', (payload: BbqGrillPayload) => {
    if (!payload) return;
    const res = roomManager.grillBbq(socket.id, payload.sourceItemId);
    if (!res) return;
    if (!res.ok) {
      socket.emit('inventory:full', { message: res.message });
      return;
    }
    socket.emit('inventory:updated', { inventory: res.inventory, floatText: res.floatText });
    io.to(res.roomId).emit('player:held_updated', {
      playerId: res.player.id,
      heldItem: res.player.heldItem ?? null,
    });
    io.to(res.roomId).emit('player:exp_gained', res.expAward);
    io.to(res.roomId).emit('coliving:updated', {
      coLiving: roomManager.getRoomCoLiving(res.roomId),
      notice: res.notice,
    });
  });

  socket.on('whiteboard:stroke', (payload: WhiteboardStrokePayload) => {
    if (!payload || !Array.isArray(payload.cells)) return;
    const res = roomManager.applyWhiteboardStroke(socket.id, payload.cells, true);
    if (!res) return;
    io.to(res.roomId).emit('whiteboard:updated', {
      whiteboardGrid: res.whiteboardGrid,
      byNickname: res.byNickname,
    });
  });

  socket.on('whiteboard:undo', () => {
    const res = roomManager.undoWhiteboard(socket.id);
    if (!res) return;
    io.to(res.roomId).emit('whiteboard:updated', {
      whiteboardGrid: res.whiteboardGrid,
      byNickname: res.byNickname,
    });
  });

  socket.on('whiteboard:clear', () => {
    const res = roomManager.clearWhiteboard(socket.id);
    if (!res) return;
    io.to(res.roomId).emit('whiteboard:updated', {
      whiteboardGrid: res.whiteboardGrid,
      byNickname: res.byNickname,
    });
  });

  socket.on('mading:add', (payload: MadingAddPayload) => {
    if (!payload) return;
    const res = roomManager.addMadingNote(socket.id, payload.text, payload.color);
    if (!res) return;
    if (!res.ok) {
      socket.emit('inventory:full', { message: res.message });
      return;
    }
    io.to(res.roomId).emit('social:updated', { social: res.social, notice: res.notice });
  });

  socket.on('mading:delete', (payload: MadingDeletePayload) => {
    if (!payload) return;
    const res = roomManager.deleteMadingNote(socket.id, payload.noteId);
    if (!res) return;
    if (!res.ok) {
      socket.emit('admin:error', { message: res.message });
      return;
    }
    io.to(res.roomId).emit('social:updated', { social: res.social });
  });

  socket.on('wheel:update_options', (payload: WheelUpdatePayload) => {
    if (!payload || !Array.isArray(payload.options)) return;
    const res = roomManager.updateWheelOptions(socket.id, payload.options);
    if (!res) return;
    io.to(res.roomId).emit('social:updated', { social: res.social });
  });

  socket.on('wheel:spin', () => {
    const res = roomManager.spinWheel(socket.id);
    if (!res) return;
    io.to(res.roomId).emit('social:updated', { social: res.social });
  });

  socket.on('photo:frame', (payload: PhotoFramePayload) => {
    if (!payload || typeof payload.dataUrl !== 'string') return;
    const res = roomManager.setFramedPhoto(socket.id, payload.dataUrl);
    if (!res) return;
    io.to(res.roomId).emit('social:updated', { social: res.social, notice: res.notice });
  });

  socket.on('rps:challenge', (payload: RpsChallengePayload) => {
    if (!payload) return;
    const ch = roomManager.createRpsChallenge(socket.id, payload.targetPlayerId);
    if (!ch) return;
    io.to(ch.toPlayerId).emit('rps:challenged', {
      challengeId: ch.challengeId,
      fromPlayerId: ch.fromPlayerId,
      fromNickname: ch.fromNickname,
      expiresAt: ch.expiresAt,
    });
  });

  socket.on('rps:respond', (payload: RpsRespondPayload) => {
    if (!payload) return;
    const res = roomManager.respondRpsChallenge(socket.id, payload.challengeId, Boolean(payload.accept));
    if (!res) return;
    if (!res.accepted) {
      io.to(res.challenge.fromPlayerId).emit('rps:declined', {
        byNickname: res.challenge.toNickname,
      });
      return;
    }
    const m = res.match;
    io.to(m.playerAId).emit('rps:started', {
      matchId: m.matchId,
      opponentId: m.playerBId,
      opponentNickname: m.playerBNickname,
      endsAt: m.endsAt,
    });
    io.to(m.playerBId).emit('rps:started', {
      matchId: m.matchId,
      opponentId: m.playerAId,
      opponentNickname: m.playerANickname,
      endsAt: m.endsAt,
    });
    setTimeout(() => {
      const done = roomManager.resolveRpsTimeout(m.matchId);
      if (!done) return;
      io.to(done.roomId).emit('rps:result', done.result);
      if (done.expAward) io.to(done.roomId).emit('player:exp_gained', done.expAward);
    }, 3750);
  });

  socket.on('rps:pick', (payload: RpsPickPayload) => {
    if (!payload) return;
    const done = roomManager.pickRpsChoice(socket.id, payload.matchId, payload.choice);
    if (!done) return;
    io.to(done.roomId).emit('rps:result', done.result);
    if (done.expAward) io.to(done.roomId).emit('player:exp_gained', done.expAward);
  });

  socket.on('rps:timeout', (payload: { matchId?: string }) => {
    if (!payload?.matchId) return;
    const done = roomManager.resolveRpsTimeout(payload.matchId);
    if (!done) return;
    io.to(done.roomId).emit('rps:result', done.result);
    if (done.expAward) io.to(done.roomId).emit('player:exp_gained', done.expAward);
  });

  // =========================================================================
  // EKONOMI KOIN, SHIPPING BIN, DEKORASI KAMAR, AKUARIUM, MINIMARKET, & CLAW MACHINE
  // =========================================================================
  socket.on('shop:sell', (payload: ShopSellPayload) => {
    if (!payload) return;
    const res = roomManager.sellItem(socket.id, payload.itemId, payload.qty ?? 1, Boolean(payload.all));
    if (!res) return;
    socket.emit('inventory:updated', { inventory: res.inventory, floatText: res.floatText });
    io.to(res.roomId).emit('player:held_updated', {
      playerId: res.player.id,
      heldItem: res.player.heldItem ?? null,
    });
    io.to(res.roomId).emit('economy:updated', { economy: res.economy, notice: res.notice });
  });

  socket.on('shop:sell_all_produce', () => {
    const res = roomManager.sellAllProduce(socket.id);
    if (!res) return;
    socket.emit('inventory:updated', { inventory: res.inventory, floatText: res.floatText });
    io.to(res.roomId).emit('player:held_updated', {
      playerId: res.player.id,
      heldItem: res.player.heldItem ?? null,
    });
    io.to(res.roomId).emit('economy:updated', { economy: res.economy, notice: res.notice });
  });

  socket.on('shop:buy_decor', (payload: ShopBuyDecorPayload) => {
    if (!payload) return;
    const res = roomManager.buyDecor(socket.id, payload.decorId);
    if (!res) return;
    if (!res.ok) {
      socket.emit('inventory:full', { message: res.message });
      return;
    }
    io.to(res.roomId).emit('economy:updated', { economy: res.economy, notice: res.notice });
  });

  socket.on('room:set_decor', (payload: RoomSetDecorPayload) => {
    if (!payload) return;
    const res = roomManager.setRoomDecor(socket.id, payload.anchorId, payload.decorId ?? null);
    if (!res) return;
    if (!res.ok) {
      socket.emit('inventory:full', { message: res.message });
      return;
    }
    io.to(res.roomId).emit('economy:updated', { economy: res.economy, notice: res.notice });
  });

  socket.on('aquarium:add_fish', (payload: AquariumAddFishPayload) => {
    if (!payload) return;
    const res = roomManager.addAquariumFish(socket.id, payload.fishItemId);
    if (!res) return;
    if (!res.ok) {
      socket.emit('inventory:full', { message: res.message });
      return;
    }
    socket.emit('inventory:updated', { inventory: res.inventory });
    io.to(res.roomId).emit('player:held_updated', {
      playerId: res.player.id,
      heldItem: res.player.heldItem ?? null,
    });
    io.to(res.roomId).emit('economy:updated', { economy: res.economy, notice: res.notice });
  });

  socket.on('aquarium:remove_fish', (payload: AquariumRemoveFishPayload) => {
    if (!payload) return;
    const res = roomManager.removeAquariumFish(socket.id, payload.fishUid);
    if (!res) return;
    if (!res.ok) {
      socket.emit('inventory:full', { message: res.message });
      return;
    }
    socket.emit('inventory:updated', { inventory: res.inventory });
    io.to(res.roomId).emit('economy:updated', { economy: res.economy });
  });

  socket.on('shop:buy_grocery', (payload: ShopBuyGroceryPayload) => {
    if (!payload) return;
    const res = roomManager.buyGrocery(socket.id, payload.itemId, payload.qty ?? 1);
    if (!res) return;
    if (!res.ok) {
      socket.emit('inventory:full', { message: res.message });
      return;
    }
    socket.emit('inventory:updated', { inventory: res.inventory, floatText: res.floatText });
    io.to(res.roomId).emit('economy:updated', { economy: res.economy, notice: res.notice });
  });

  socket.on('claw:start', () => {
    const res = roomManager.startClawMachine(socket.id);
    if (!res) return;
    if (!res.ok) {
      socket.emit('inventory:full', { message: res.message });
      return;
    }
    socket.emit('claw:started', { sessionId: res.sessionId, coins: res.coins });
    io.to(res.roomId).emit('economy:updated', { economy: res.economy });
  });

  socket.on('claw:grab', (payload: ClawGrabPayload) => {
    if (!payload || typeof payload.sessionId !== 'string') return;
    const res = roomManager.resolveClawGrab(socket.id, payload.sessionId, Boolean(payload.success), payload.prizeId);
    if (!res) return;
    socket.emit('claw:result', {
      success: res.success,
      prizeId: res.prizeId,
      prizeName: res.prizeName,
      icon: res.icon,
      coins: res.coins,
    });
    if (res.inventory) {
      socket.emit('inventory:updated', {
        inventory: res.inventory,
        floatText: res.success && res.icon && res.prizeName ? `+1 ${res.icon} ${res.prizeName}` : undefined,
      });
    }
    if (res.expAward) {
      io.to(res.roomId).emit('player:exp_gained', res.expAward);
    }
    io.to(res.roomId).emit('economy:updated', { economy: res.economy, notice: res.notice });
  });

  // =========================================================================
  // PANTAI (RAKIT 4 PENUMPANG) & HUTAN PINUS (FORAGING + KUNANG-KUNANG)
  // =========================================================================
  socket.on('forest:forage', (payload: ForestForagePayload) => {
    if (!payload || typeof payload.spotId !== 'string') return;
    const res = roomManager.forageForestSpot(socket.id, payload.spotId);
    if (!res) return;
    if (!res.ok) {
      socket.emit('inventory:full', { message: res.message });
      return;
    }
    socket.emit('inventory:updated', { inventory: res.inventory, floatText: res.floatText });
    io.to(res.roomId).emit('player:exp_gained', res.expAward);
    io.to(res.roomId).emit('nature:updated', { nature: res.nature, notice: res.notice });
  });

  socket.on('forest:catch_firefly', () => {
    const res = roomManager.catchForestFirefly(socket.id);
    if (!res) return;
    if (!res.ok) {
      socket.emit('inventory:full', { message: res.message });
      return;
    }
    socket.emit('inventory:updated', { inventory: res.inventory, floatText: res.floatText });
    io.to(res.roomId).emit('player:exp_gained', res.expAward);
    io.to(res.roomId).emit('economy:updated', { economy: res.economy, notice: res.notice });
  });

  socket.on('beach:boat_board', () => {
    const res = roomManager.boardBeachBoat(socket.id);
    if (!res) return;
    io.to(res.roomId).emit('nature:updated', { nature: res.nature });
    emitToSameZone(res.roomId, 'beach', 'player:updated', {
      playerId: res.player.id,
      x: res.player.x,
      y: res.player.y,
      direction: res.player.direction,
      state: res.player.state,
      seatId: res.player.seatId,
      onScooter: false,
    });
  });

  socket.on('beach:boat_leave', () => {
    const res = roomManager.leaveBeachBoat(socket.id);
    if (!res) return;
    io.to(res.roomId).emit('nature:updated', { nature: res.nature });
    emitToSameZone(res.roomId, 'beach', 'player:updated', {
      playerId: res.player.id,
      x: res.player.x,
      y: res.player.y,
      direction: res.player.direction,
      state: res.player.state,
      seatId: null,
      teleported: true,
    });
  });

  socket.on('beach:boat_move', (payload: BeachBoatMovePayload) => {
    if (!payload) return;
    const res = roomManager.moveBeachBoat(socket.id, payload.gx, payload.gy, payload.direction);
    if (!res) return;
    io.to(res.roomId).emit('nature:updated', { nature: res.nature });
    for (const p of res.passengers) {
      emitToSameZone(
        res.roomId,
        'beach',
        'player:updated',
        {
          playerId: p.id,
          x: p.x,
          y: p.y,
          direction: p.direction,
          state: p.state,
          seatId: p.seatId,
          onScooter: false,
        },
        socket.id
      );
    }
  });

  // =========================================================================
  // PASAR MALAM (ADMIN TOGGLE, JAJANAN, RING TOSS, KEMBANG API) & GUA KRISTAL RAHASIA
  // =========================================================================
  socket.on('admin:toggle_night_market', (payload: AdminToggleNightMarketPayload) => {
    if (!payload) return;
    const res = roomManager.toggleAdminNightMarket(socket.id, Boolean(payload.open));
    if (!res) {
      socket.emit('admin:error', { message: 'Hanya Admin [ILKOM 1] yang dapat membuka paksa Pasar Malam.' });
      return;
    }
    io.to(res.roomId).emit('special:updated', { special: res.special, notice: res.notice });
    for (const ev of res.evicted) {
      io.to(res.roomId).emit('player:zone_changed', {
        playerId: ev.id,
        nickname: ev.nickname,
        zoneId: ev.zoneId,
        fromZoneId: 'night_market',
        x: ev.x,
        y: ev.y,
        direction: ev.direction,
      });
    }
  });

  socket.on('cave:discover', (payload: CaveDiscoverPayload) => {
    if (!payload || (payload.from !== 'beach' && payload.from !== 'forest')) return;
    const res = roomManager.discoverAndEnterCrystalCave(socket.id, payload.from);
    if (!res) return;
    io.to(res.roomId).emit('player:zone_changed', {
      playerId: res.player.id,
      nickname: res.player.nickname,
      zoneId: res.player.zoneId,
      fromZoneId: res.fromZoneId,
      x: res.player.x,
      y: res.player.y,
      direction: res.player.direction,
    });
    if (res.fromZoneId === 'beach') {
      io.to(res.roomId).emit('nature:updated', { nature: res.nature });
    }
    if (res.firstTime) {
      io.to(res.roomId).emit('special:updated', { special: res.special, notice: res.notice });
      if (res.expAward) io.to(res.roomId).emit('player:exp_gained', res.expAward);
    }
  });

  socket.on('nightmarket:buy_snack', (payload: NightMarketBuySnackPayload) => {
    if (!payload) return;
    const res = roomManager.buyNightMarketSnack(socket.id, payload.snackId);
    if (!res) return;
    if (!res.ok) {
      socket.emit('inventory:full', { message: res.message });
      return;
    }
    socket.emit('inventory:updated', { inventory: res.inventory, floatText: res.floatText });
    io.to(res.roomId).emit('economy:updated', { economy: res.economy, notice: res.notice });
  });

  socket.on('nightmarket:buy_toy', (payload: NightMarketBuyToyPayload) => {
    if (!payload) return;
    const res = roomManager.buyNightMarketToy(socket.id, payload.toyId);
    if (!res) return;
    if (!res.ok) {
      socket.emit('inventory:full', { message: res.message });
      return;
    }
    socket.emit('inventory:updated', { inventory: res.inventory, floatText: res.floatText });
    io.to(res.roomId).emit('economy:updated', { economy: res.economy, notice: res.notice });
  });

  socket.on('ringtoss:start', () => {
    const res = roomManager.startRingToss(socket.id);
    if (!res) return;
    if (!res.ok) {
      socket.emit('inventory:full', { message: res.message });
      return;
    }
    socket.emit('ringtoss:started', { sessionId: res.sessionId, coins: res.coins });
    io.to(res.roomId).emit('economy:updated', { economy: res.economy });
  });

  socket.on('ringtoss:throw', (payload: RingTossThrowPayload) => {
    if (!payload || typeof payload.sessionId !== 'string') return;
    const res = roomManager.resolveRingToss(socket.id, payload.sessionId, Number(payload.accuracy));
    if (!res) return;
    socket.emit('ringtoss:result', {
      tier: res.tier,
      coinsWon: res.coinsWon,
      prizeId: res.prizeId,
      prizeName: res.prizeName,
      icon: res.icon,
      coins: res.coins,
    });
    socket.emit('inventory:updated', {
      inventory: res.inventory,
      floatText: res.prizeName ? `+1 ${res.icon ?? '🏮'} ${res.prizeName}` : undefined,
    });
    if (res.expAward) io.to(res.roomId).emit('player:exp_gained', res.expAward);
    io.to(res.roomId).emit('economy:updated', { economy: res.economy, notice: res.notice });
  });

  socket.on('world:use_toy', (payload: OutdoorEffectUsePayload) => {
    if (!payload) return;
    const res = roomManager.useOutdoorToy(socket.id, payload.itemId, payload.gx, payload.gy);
    if (!res) return;
    if (!res.ok) {
      socket.emit('inventory:full', { message: res.message });
      return;
    }
    socket.emit('inventory:updated', { inventory: res.inventory });
    io.to(res.roomId).emit('player:held_updated', {
      playerId: res.player.id,
      heldItem: res.player.heldItem ?? null,
    });
    emitToSameZone(res.roomId, res.zoneId, 'world:sky_effect', {
      zoneId: res.zoneId,
      itemId: res.itemId,
      gx: res.gx,
      gy: res.gy,
      playerId: res.player.id,
      nickname: res.player.nickname,
      timestamp: Date.now(),
    });
  });

  // =========================================================================
  // 4 MINI-GAME MULTIPLAYER: PETAK UMPET, TEBAK GAMBAR, BAND JAM, & BALAP SKUTER
  // =========================================================================
  socket.on('hideseek:start', (payload: HideSeekStartPayload) => {
    if (!payload) return;
    const res = roomManager.startHideSeek(socket.id, payload.area, payload.durationSec);
    if (!res) return;
    if (!res.ok) {
      socket.emit('inventory:full', { message: res.message });
      return;
    }
    for (const rel of res.relocated) {
      io.to(res.roomId).emit('player:zone_changed', {
        playerId: rel.player.id,
        nickname: rel.player.nickname,
        zoneId: rel.player.zoneId,
        fromZoneId: rel.fromZoneId,
        x: rel.player.x,
        y: rel.player.y,
        direction: rel.player.direction,
      });
    }
    io.to(res.roomId).emit('minigames:updated', {
      minigames: res.minigames,
      notice: res.notice,
    });
  });

  socket.on('hideseek:catch', (payload: HideSeekCatchPayload) => {
    if (!payload || typeof payload.targetPlayerId !== 'string') return;
    const res = roomManager.catchHideSeekPlayer(socket.id, payload.targetPlayerId);
    if (!res) return;
    io.to(res.roomId).emit('minigames:updated', {
      minigames: res.minigames,
      notice: res.notice,
    });
    if (res.economy) {
      io.to(res.roomId).emit('economy:updated', { economy: res.economy });
    }
    if (res.expAward) {
      io.to(res.roomId).emit('player:exp_gained', res.expAward);
    }
  });

  socket.on('hideseek:stop', () => {
    const res = roomManager.stopHideSeek(socket.id);
    if (!res) return;
    if (!res.ok) {
      socket.emit('admin:error', { message: res.message });
      return;
    }
    io.to(res.roomId).emit('minigames:updated', {
      minigames: res.minigames,
      notice: res.notice,
    });
  });

  socket.on('gartic:start', () => {
    const res = roomManager.startGarticRound(socket.id);
    if (!res) return;
    if (!res.ok) {
      socket.emit('inventory:full', { message: res.message });
      return;
    }
    io.to(res.roomId).emit('whiteboard:updated', {
      whiteboardGrid: res.whiteboardGrid,
      byNickname: 'Tebak Gambar',
    });
    io.to(res.roomId).emit('minigames:updated', {
      minigames: res.minigames,
      notice: res.notice,
    });
    io.to(res.drawerId).emit('gartic:secret_word', {
      roundId: res.roundId,
      word: res.secretWord,
      category: res.category,
    });
  });

  socket.on('gartic:guess', (payload: GarticGuessPayload) => {
    const guessStr =
      typeof payload?.guess === 'string'
        ? payload.guess
        : typeof payload?.text === 'string'
          ? payload.text
          : '';
    if (!guessStr) return;
    const res = roomManager.submitGarticGuess(socket.id, guessStr, false);
    if (!res) return;
    if (res.matched) {
      io.to(res.roomId).emit('minigames:updated', {
        minigames: res.minigames,
        notice: res.notice,
      });
      io.to(res.roomId).emit('economy:updated', { economy: res.economy });
      for (const aw of res.expAwards) {
        io.to(res.roomId).emit('player:exp_gained', aw);
      }
    } else {
      io.to(res.roomId).emit('minigames:updated', {
        minigames: res.minigames,
      });
    }
  });

  socket.on('gartic:stop', () => {
    const res = roomManager.stopGartic(socket.id);
    if (!res) return;
    io.to(res.roomId).emit('minigames:updated', {
      minigames: res.minigames,
      notice: res.notice,
    });
  });

  socket.on('music:note', (payload: MusicNotePayload) => {
    const player = roomManager.getPlayer(socket.id);
    if (!player || !payload || !VALID_BAND_INSTRUMENTS.has(payload.instrument)) return;
    const noteIndex = Math.max(0, Math.min(7, Math.floor(Number(payload.noteIndex) || 0)));
    emitToSameZone(player.roomId, player.zoneId, 'music:note_played', {
      playerId: player.id,
      nickname: player.nickname,
      zoneId: player.zoneId,
      instrument: payload.instrument,
      noteIndex,
      timestamp: Date.now(),
    });
  });

  socket.on('race:start', (payload: RaceStartPayload) => {
    if (!payload) return;
    const res = roomManager.startRace(socket.id, payload.trackId, payload.mode === 'multi' ? 'multi' : 'solo');
    if (!res) return;
    if (!res.ok) {
      socket.emit('inventory:full', { message: res.message });
      return;
    }
    for (const p of res.participants) {
      emitToSameZone(res.roomId, res.trackId, 'player:updated', {
        playerId: p.id,
        x: p.x,
        y: p.y,
        direction: p.direction,
        state: p.state,
        sleepBedId: null,
        seatId: null,
        onScooter: true,
        teleported: true,
      });
    }
    io.to(res.roomId).emit('minigames:updated', {
      minigames: res.minigames,
      notice: res.notice,
    });
  });

  socket.on('race:finish', (payload: RaceFinishPayload) => {
    if (!payload) return;
    const res = roomManager.finishRace(socket.id, payload.trackId, payload.raceId, payload.timeMs);
    if (!res) return;
    emitToSameZone(res.roomId, res.trackId, 'player:updated', {
      playerId: res.player.id,
      x: res.player.x,
      y: res.player.y,
      direction: res.player.direction,
      state: res.player.state,
      onScooter: Boolean(res.player.onScooter),
    });
    io.to(res.roomId).emit('minigames:updated', {
      minigames: res.minigames,
      notice: res.notice,
    });
    io.to(res.roomId).emit('economy:updated', { economy: res.economy });
    io.to(res.roomId).emit('player:exp_gained', res.expAward);
  });

  socket.on('race:cancel', (payload: RaceCancelPayload) => {
    if (!payload) return;
    const res = roomManager.cancelRace(socket.id, payload.trackId);
    if (!res) return;
    emitToSameZone(res.roomId, res.player.zoneId, 'player:updated', {
      playerId: res.player.id,
      x: res.player.x,
      y: res.player.y,
      direction: res.player.direction,
      state: res.player.state,
      onScooter: Boolean(res.player.onScooter),
    });
    io.to(res.roomId).emit('minigames:updated', { minigames: res.minigames });
  });

  // Mini-game 5: 💣 Sambung Kata Bom (Word Chain Bomb)
  socket.on('wordchain:start', (payload: WordChainStartPayload) => {
    if (!payload) return;
    const res = roomManager.startWordChain(
      socket.id,
      payload.mode === 'syllable' ? 'syllable' : 'last_letter',
      Boolean(payload.solo)
    );
    if (!res) return;
    if (!res.ok) {
      socket.emit('inventory:full', { message: res.message });
      return;
    }
    io.to(res.roomId).emit('minigames:updated', {
      minigames: res.minigames,
      notice: res.notice,
    });
  });

  socket.on('wordchain:submit', (payload: WordChainSubmitPayload) => {
    if (!payload || typeof payload.word !== 'string') return;
    const res = roomManager.submitWordChain(socket.id, payload.word);
    if (!res) return;
    if (!res.ok) {
      socket.emit('wordchain:rejected', { reason: res.reason });
      return;
    }
    io.to(res.roomId).emit('minigames:updated', {
      minigames: res.minigames,
    });
  });

  socket.on('wordchain:stop', () => {
    const res = roomManager.stopWordChain(socket.id);
    if (!res) return;
    if (!res.ok) {
      socket.emit('admin:error', { message: res.message });
      return;
    }
    io.to(res.roomId).emit('minigames:updated', {
      minigames: res.minigames,
      notice: res.notice,
    });
  });

  socket.on('disconnect', () => {
    const left = roomManager.leaveRoom(socket.id);
    if (left) {
      socket.to(left.roomId).emit('player:left', { playerId: left.playerId });
      io.to(left.roomId).emit('room:slots_updated', { occupiedSlots: left.occupiedSlots });
      io.to(left.roomId).emit('sleep:vote_status', left.sleepVote);
      if (left.minigamesUpdated) {
        io.to(left.roomId).emit('minigames:updated', {
          minigames: left.minigamesUpdated.minigames,
          notice: left.minigamesUpdated.notice,
        });
        if (left.minigamesUpdated.economy) {
          io.to(left.roomId).emit('economy:updated', { economy: left.minigamesUpdated.economy });
        }
        if (left.minigamesUpdated.expAwards) {
          for (const aw of left.minigamesUpdated.expAwards) {
            io.to(left.roomId).emit('player:exp_gained', aw);
          }
        }
      }
    }
  });
});

// Loop Jam Dunia Game (1 detik nyata = 1 menit game), auto-clear piring kosong, & Sleep Skip 5 detik!
let clockTickCount = 0;
setInterval(() => {
  clockTickCount++;
  const ticks = roomManager.tickAllRoomClocks();
  for (const t of ticks) {
    if (t.morningSkip) {
      io.to(t.roomId).emit('world:morning_skip', {
        gameDay: t.morningSkip.gameDay,
        gameMinutes: t.morningSkip.gameMinutes,
        weather: t.morningSkip.weather,
        coLiving: t.morningSkip.coLiving,
        wokenPlayers: t.morningSkip.wokenPlayers,
        clock: t.clock,
      });
      io.to(t.roomId).emit('nature:updated', { nature: roomManager.getRoomNature(t.roomId) });
      for (const aw of t.morningSkip.expAwards) {
        io.to(t.roomId).emit('player:exp_gained', aw);
      }
      if (t.sleepVote) io.to(t.roomId).emit('sleep:vote_status', t.sleepVote);
    } else {
      if (t.tableCleaned) {
        io.to(t.roomId).emit('coliving:updated', { coLiving: t.tableCleaned });
      }
      // Sinkronkan jam game berkala setiap 10 detik nyata agar klien tetap akurat 100%
      if (clockTickCount % 10 === 0) {
        io.to(t.roomId).emit('world:clock', t.clock);
      }
    }
    if (t.minigamesUpdate) {
      io.to(t.roomId).emit('minigames:updated', {
        minigames: t.minigamesUpdate.minigames,
        notice: t.minigamesUpdate.notice,
      });
      if (t.minigamesUpdate.economy) {
        io.to(t.roomId).emit('economy:updated', { economy: t.minigamesUpdate.economy });
      }
      if (t.minigamesUpdate.expAwards) {
        for (const aw of t.minigamesUpdate.expAwards) {
          io.to(t.roomId).emit('player:exp_gained', aw);
        }
      }
    }
    if (t.evictedNightMarket && t.evictedNightMarket.length > 0) {
      for (const ev of t.evictedNightMarket) {
        io.to(t.roomId).emit('player:zone_changed', {
          playerId: ev.id,
          nickname: ev.nickname,
          zoneId: ev.zoneId,
          fromZoneId: 'night_market',
          x: ev.x,
          y: ev.y,
          direction: ev.direction,
        });
      }
      io.to(t.roomId).emit('special:updated', {
        special: roomManager.getRoomSpecial(t.roomId),
        notice: '🏮 Pasar Malam tutup (lewat 03:00)! Pengunjung kembali ke Jalan Kompleks.',
      });
    }
  }
}, 1000);

// Loop AI Kucing Apartemen + Ayam Ternak + Telur + Restock Bahan Pokok setiap 4.5 detik
setInterval(() => {
  const updates = roomManager.tickAllRoomCats();
  for (const u of updates) {
    io.to(u.roomId).emit('cats:updated', { cats: u.cats });
  }
  const coUpdates = roomManager.tickAllRoomCoLiving();
  for (const cu of coUpdates) {
    io.to(cu.roomId).emit('coliving:updated', { coLiving: cu.coLiving });
    if (cu.nature) {
      io.to(cu.roomId).emit('nature:updated', { nature: cu.nature });
    }
  }
}, 4500);

process.on('SIGINT', () => {
  roomManager.flushPersistence();
  process.exit(0);
});
process.on('SIGTERM', () => {
  roomManager.flushPersistence();
  process.exit(0);
});

httpServer.listen(PORT, '0.0.0.0', () => {
  console.log(`[Basecamp Server] Berjalan di http://0.0.0.0:${PORT}`);
});

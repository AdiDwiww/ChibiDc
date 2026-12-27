import { DiscordSDK } from '@discord/embedded-app-sdk';

export interface DiscordSession {
  mode: 'discord';
  roomId: string;
  channelId: string | null;
  userId: string;
  nickname: string;
  sdk: DiscordSDK;
  openExternalLink: (url: string) => Promise<boolean>;
  subscribeSpeaking: (
    onSpeakingChange: (discordUserId: string, isSpeaking: boolean) => void
  ) => Promise<() => void>;
}

/**
 * Mendeteksi apakah aplikasi sedang dijalankan di dalam iframe Discord Activities.
 * Discord selalu menyertakan query parameter `frame_id` dan `instance_id`.
 */
export function isRunningInsideDiscord(): boolean {
  const params = new URLSearchParams(window.location.search);
  return params.has('frame_id') && params.has('instance_id');
}

/**
 * Inisialisasi penuh @discord/embedded-app-sdk:
 * 1. ready()
 * 2. authorize() -> dapat OAuth2 code
 * 3. POST /.proxy/api/token -> tukar code menjadi access_token via backend
 * 4. authenticate({ access_token }) -> dapat info user Discord
 * 5. Pakai discordSdk.instanceId sebagai Room ID otomatis
 * 6. Siapkan subscriber SPEAKING_START & SPEAKING_STOP untuk channel suara aktif
 */
async function resolveDiscordClientId(): Promise<string> {
  const fromVite = (import.meta.env.VITE_DISCORD_CLIENT_ID as string | undefined)?.trim();
  if (fromVite && fromVite !== 'your_discord_application_client_id') {
    return fromVite;
  }

  // Ambil Client ID publik dari server runtime (cocok untuk Docker / Hugging Face Spaces)
  try {
    const res = await fetch('/.proxy/api/config');
    if (res.ok) {
      const data = (await res.json()) as { discordClientId?: string };
      if (data.discordClientId?.trim()) {
        return data.discordClientId.trim();
      }
    }
  } catch {
    // Fallback ke hostname Discord Proxy di bawah
  }

  // Fallback otomatis dari hostname iframe Discord: <CLIENT_ID>.discordsays.com
  const hostMatch = window.location.hostname.match(/^(\d+)\.discordsays\.com$/);
  if (hostMatch?.[1]) {
    return hostMatch[1];
  }

  throw new Error(
    'DISCORD_CLIENT_ID belum diatur. Isi DISCORD_CLIENT_ID di Environment / Secrets server.'
  );
}

export async function initDiscordActivity(): Promise<DiscordSession> {
  const clientId = await resolveDiscordClientId();

  const discordSdk = new DiscordSDK(clientId);
  await discordSdk.ready();

  const { code } = await discordSdk.commands.authorize({
    client_id: clientId,
    response_type: 'code',
    state: '',
    prompt: 'none',
    scope: ['identify', 'guilds', 'rpc.voice.read'],
  });

  // Di dalam iframe Discord, rute /.proxy/api/token akan diteruskan oleh Discord Proxy ke /api/token backend
  const tokenRes = await fetch('/.proxy/api/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code }),
  });

  if (!tokenRes.ok) {
    const errBody = await tokenRes.json().catch(() => ({}));
    throw new Error(
      (errBody as { error?: string }).error ||
        `Gagal menukar token OAuth2 Discord (HTTP ${tokenRes.status}).`
    );
  }

  const { access_token } = (await tokenRes.json()) as { access_token: string };
  const auth = await discordSdk.commands.authenticate({ access_token });
  if (!auth?.user) {
    throw new Error('Autentikasi Discord SDK gagal mendapatkan data pengguna.');
  }

  const nickname = auth.user.global_name || auth.user.username || 'Member';
  const guildId = discordSdk.guildId ?? null;
  const channelId = discordSdk.channelId ?? null;
  // Gunakan guildId (permanen per Server Discord) atau channelId (permanen per DM/Grup)
  // sebagai Room ID agar progres EXP, Koin, Tas, Dekorasi & Dunia TIDAK PERNAH reset saat Activity dibuka ulang!
  const roomId = guildId
    ? `guild_${guildId}`
    : channelId
      ? `ch_${channelId}`
      : discordSdk.locationId
        ? `loc_${discordSdk.locationId}`
        : discordSdk.instanceId || 'discord-room';

  const subscribeSpeaking = async (
    onSpeakingChange: (discordUserId: string, isSpeaking: boolean) => void
  ): Promise<() => void> => {
    if (!channelId) {
      return () => {};
    }

    const handleStart = (event: { user_id: string }) => {
      if (event?.user_id) {
        onSpeakingChange(event.user_id, true);
      }
    };

    const handleStop = (event: { user_id: string }) => {
      if (event?.user_id) {
        onSpeakingChange(event.user_id, false);
      }
    };

    try {
      await discordSdk.subscribe('SPEAKING_START', handleStart, { channel_id: channelId });
      await discordSdk.subscribe('SPEAKING_STOP', handleStop, { channel_id: channelId });
    } catch (err) {
      console.warn('[DiscordSDK] Gagal subscribe SPEAKING_START/STOP:', err);
    }

    return () => {
      void discordSdk.unsubscribe('SPEAKING_START', handleStart, { channel_id: channelId });
      void discordSdk.unsubscribe('SPEAKING_STOP', handleStop, { channel_id: channelId });
    };
  };

  const openExternalLink = async (url: string): Promise<boolean> => {
    try {
      const res = await discordSdk.commands.openExternalLink({ url });
      return res?.opened !== false;
    } catch (err) {
      console.warn('[DiscordSDK] openExternalLink gagal:', err);
      return false;
    }
  };

  return {
    mode: 'discord',
    roomId,
    channelId,
    userId: auth.user.id,
    nickname,
    sdk: discordSdk,
    openExternalLink,
    subscribeSpeaking,
  };
}

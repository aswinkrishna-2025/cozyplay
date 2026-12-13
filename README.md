# Cozyplay

[Open Cozyplay](https://aswinkrishna-2025.github.io/cozyplay/) in Chrome or Edge. Click **Choose video** to select any video file, click **Invite partner**, and send the copied link privately. Your partner should open the full invite in a regular browser and tap to start if prompted. Only the host can play, pause, or seek. Each person can adjust their own sound. Rotate a phone during playback for a full-window view. Tap an incoming message within two seconds to reply, or use the chat button in the player at any time.

Both browsers must support the video and audio codecs. MP4 with H.264 and AAC or WebM with VP9 and Opus are good choices. If prompted, tap to start with sound. Buffering and autoplay prompts stay local. Playback catches up when the missing section has loaded. To wait for your partner, pause manually.

Keep the host tab open and the PC awake. Reloading the host page creates a new room. Use **••• → End room** to stop sharing. Share only movies you have permission to share. Anyone with the invitation can join an available seat and save the original video bytes.

The public GitHub Pages site uses PeerJS signaling and Google STUN to establish a WebRTC data channel. The two browsers exchange the original video with its audio in chunks, playback updates and chat. GitHub does not store your selected movie or chat. The two peers may learn each other's network addresses. The guest needs service workers enabled. Some firewalls, mobile networks or strict NAT setups prevent direct connections. Playback quality depends on the host upload and guest download speed.

## Optional Windows server fallback

A private two-person movie room hosted on your Windows PC. Requires Node.js 22 or later. No npm install is needed to run it.

## Different networks

1. On the host PC, install [Tailscale for Windows](https://tailscale.com/download/windows) and sign in. Only the host needs this. Use a machine without an existing Tailscale Serve or Funnel site on port 443.
2. Double-click **Start Online.cmd**. Follow any Funnel approval link shown in the terminal. If the command exits after approval, run it again. Wait for **Online invite ready**.
3. In the host browser, click **Choose video**. Allow time and free disk space for one temporary copy. Use an H.264 video with AAC audio for compatibility. The file limit is 50 GiB.
4. Click **Invite partner** and send the copied link privately. Keep the address in your own browser private. Your partner opens the invite in a browser and taps to join playback if prompted.
5. Keep the terminal open and the PC awake. Either person can pause, play or seek. The other player follows after a short network delay. If video stalls, pause together to allow buffering.
6. Use **••• → End room** to remove the temporary movie, clear chat and invalidate the invite. Press Ctrl+C in the terminal to stop the server and foreground Funnel. A forced shutdown may leave a temporary copy in the Windows temp directory under a cozy- folder.

The online launcher exposes the room website via [Tailscale Funnel](https://tailscale.com/docs/features/tailscale-funnel). The invitation acts as a password. Anyone with it can access the movie and chat, including saving the original bytes. Share only movies you have permission to share. The link reveals your Tailscale machine and network DNS names. Funnel has bandwidth limits. Your upload and your partner's download speed must support the movie bitrate. There is no transcoding or adaptive quality.

## Same trusted Wi-Fi

Run **Start Wi-Fi.cmd** instead. Allow Node on private networks if Windows asks. The local invite uses unencrypted HTTP and needs both devices on the same trusted network. If the wrong adapter is selected, replace the IP address in the invite with your Wi-Fi IPv4 address while keeping the port and full fragment.

## Testing

Run node smoke.cjs with Playwright resolvable and Chrome installed. It uses a localhost-only server and a generated clip. To use an existing HTTPS reverse proxy instead of Funnel, set PUBLIC_URL to the external HTTPS origin and run node server.mjs. Proxy to 127.0.0.1 on port 4173 with byte range support.

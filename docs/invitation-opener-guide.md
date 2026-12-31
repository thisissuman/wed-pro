# Invitation Opener: Developer Reference & Theme Recipes

The `InvitationOpener` is a premium, reusable entrance animation wrapper for digital wedding invitations. It handles SSR checks, browser session caching (runs only once per session), audio autoplay unlocks, and animations locked by a dynamic center-splitting seal.

---

## Component API Reference

**Import Path:** `import { InvitationOpener } from "@/components/invitation-opener";`

### Props List

| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `children` | `React.ReactNode` | *Required* | The template content to reveal (Hero, Couple info, countdown, etc.). |
| `variant` | `OpenerVariant` | `"royal-door"` | The visual door/gate opening mechanism (see below). |
| `sealType` | `"wax-seal" \| "gold-coin" \| "none"` | `"wax-seal"` | Central lock element. Splits down the middle on center-parting styles. |
| `monogram` | `string` | `"❦"` | The letter(s) or symbol stamped inside the central wax seal or gold coin. |
| `primaryColor` | `string` | `"#D4AF37"` | Highlight tone for gold border outlines, vectors, and detailing. |
| `secondaryColor`| `string` | `"#6B1F1F"` | Base surface color. Generates a luxurious radial dark gradient behind. |
| `slug` | `string` | `"default"` | Caching identifier. Keeps the gate open upon refresh in a session. |
| `isPreviewMode` | `boolean` | `false` | If `true`, bypasses session caching to keep the opener visible (for editors). |

### Ruby Royale film

Ruby Royale passes a glitter cover through `cover`. The shared opener owns session state, focus, dismissal and editor bypass. A tap or keyboard activation triggers `onCoverActivate` to play the muted, inline 8.79-second film once. Escape, reduced motion and the editor bypass go directly to the invitation. The play button can repeat the film independently of the music control. Names fade in at 2.2 seconds on phones. Skip, failure, a 15-second timeout or normal completion restores the uploaded hero image or final frame. Only the couple’s names appear over the film. The date first appears on the calendar. The rounded letter lifts over 1.85 seconds with a gradual start and finish. Its editable greeting uses `hero.subtitle` in Wedding Details under Blessing, followed by the blessing message and signature.

Scrolling the full invitation showers fine gold glitter. Tapping the artwork scatters stars at the tap point. These short animations ignore links and controls, stop when idle, and stay off in the embedded editor and for reduced motion. Reduced motion also shows the letter immediately.

Only the personal Ruby invitation continues from the dance into a scroll-controlled portrait made from the supplied 10-second stop-motion clip. Normal completion scrolls to the first frame only if the guest is still at the hero. Skipping, playback errors, reduced motion and moving ahead manually prevent automatic scrolling. The last frame doubles as the static portrait in the embedded editor and reduced motion mode. Skip goes to the next visible section.

The 100 numbered WebP files in `.private-media/assembly-v4` retain the 720 × 1280 original sample sequence except for slots 16–19. Those slots contain motion-compensated intermediate frames between the retained shots 15 and 20. Use the approved sequence for later exports to avoid restoring the removed close-up. Use a new directory for replacements because the player caches frame URLs. Keep the source MP4 outside the public bundle.

The calendar turns four preceding months as the guest scrolls and sparkles on the selected day. It remains independent of the optional closing countdown. Embedded editor previews and reduced motion go straight to the wedding month. The public demo alone supplies sample portraits. Invitations use the existing bride and groom photo fields from Wedding Details. The venue embeds Google Maps using valid coordinates or the venue name and address. Inside the editor, the map waits for an explicit request to avoid sending each keystroke to Google. The closing countdown and thank-you remain independently configurable.

Asset provenance for local review — [Ruby Hour demo](https://onthelist.run/en/demo/ruby-hour/), public template 24 media. `public/media/ruby-royale/film-ruby2.mp4` is the silent 720×1280 H.264 source. The two film frames, envelope, pin, strand, textiles, paper and stage are from the same demo. The demo portraits and story backgrounds (`velvet.webp` and `velvet-wide.webp`) are original generated art. Redistribution rights for the third-party material are unverified. Confirm permission or replace those assets before public distribution.

### Available Opening Styles (`variant`)

1.  `royal-door`: 3D wooden double doors swinging open.
2.  `palace-gate`: Intricate iron/brass gate scroll designs with heavy spring hinges.
3.  `curtain-reveal`: Luxurious velvet drapery sliding apart and folding.
4.  `mandap-opening`: Hanging yellow/orange marigold garlands and fabric lifting upwards.
5.  `invitation-flap`: Realistic envelope where the wax-sealed triangular flap folds up, then card pulls.
6.  `floral-reveal`: Concentric rings of vector marigold flowers scaling and bursting.
7.  `namaste-opening`: Two elegant vector hands in prayer sliding apart horizontally.
8.  `luxury-minimal`: Sideways sliding modern pages with fine gold inset rules.

---

## How to Integrate in a New Template

To add an opener to a new template (e.g., `src/templates/modern/ModernTemplate.tsx`):

1.  **Wrap the Content**: Wrap the interior sections in the `<InvitationOpener>` wrapper. Keep the `<MusicPlayer>` *outside* the wrapper so it captures click bubbles and plays unmuted sound.
2.  **Pass Config Props**: Provide the theme colors and slug variables.

```tsx
import { InvitationOpener } from "@/components/invitation-opener";
import { ThemeProvider } from "../shared/theme/ThemeProvider";

export function CustomTemplate({ data, isPreview }) {
  const primary = data.theme?.primaryColor || "#D4AF37";
  const secondary = data.theme?.secondaryColor || "#58111A";

  return (
    <ThemeProvider theme={data.theme}>
      <InvitationOpener
        variant="royal-door"
        primaryColor={primary}
        secondaryColor={secondary}
        slug={data.slug}
        sealType="wax-seal"
        monogram={data.couple ? data.couple.bride.name[0] : "❦"}
        isPreviewMode={isPreview}
      >
        {/* Everything inside will render under the opener */}
        <HeroSection data={data} />
        <CoupleSection data={data} />
      </InvitationOpener>

      {/* Music player sits outside to capture the first tap gesture */}
      <MusicPlayer music={data.music} embedded={isPreview} />
    </ThemeProvider>
  );
}
```

---

## Visual Theme Recipes (Short Prompts)

Copy and paste these props into your template based on the design request:

### 1. Royal Crimson & Gold Entrance
> **Short Prompt:** *Crimson & Gold Royal Entrance with monogram letter 'A'*
```tsx
variant="royal-door"
sealType="wax-seal"
monogram="A"
primaryColor="#D4AF37"
secondaryColor="#58111A"
```

### 2. Palace Navy & Rose Medallion
> **Short Prompt:** *Navy Blue Gates locked by a Rose Gold medallion initialed 'M'*
```tsx
variant="palace-gate"
sealType="gold-coin"
monogram="M"
primaryColor="#F3C68F"
secondaryColor="#0F1A30"
```

### 3. Saffron Temple Mandap
> **Short Prompt:** *Temple-inspired Saffron & Terracotta arch with marigold garlands*
```tsx
variant="mandap-opening"
sealType="gold-coin"
monogram="❦"
primaryColor="#FFE088"
secondaryColor="#91381E"
```

### 4. Blush Pink Envelope Unfold
> **Short Prompt:** *A soft Blush Pink and Rose Gold envelope flap with a wax seal 'S'*
```tsx
variant="invitation-flap"
sealType="wax-seal"
monogram="S"
primaryColor="#B76E79"
secondaryColor="#2A1015"
```

### 5. Luxury Charcoal Editorial
> **Short Prompt:** *Sleek Charcoal Black minimal parting panels with a gold coin 'K'*
```tsx
variant="luxury-minimal"
sealType="gold-coin"
monogram="K"
primaryColor="#E9C349"
secondaryColor="#131313"
```

### 6. Emerald Fort Garland Entrance
> **Short Prompt:** *Emerald Green Palace gate locked by a gold seal initialed 'V'*
```tsx
variant="palace-gate"
sealType="wax-seal"
monogram="V"
primaryColor="#D4AF37"
secondaryColor="#0B2E24"
```

### 7. Traditional Namaste Welcome
> **Short Prompt:** *Deep Ruby Red entrance with folding Namaste hands greeting*
```tsx
variant="namaste-opening"
sealType="none"
primaryColor="#D4AF37"
secondaryColor="#3C0913"
```

### Personal Ruby build

The ignored server file `.private-media/ruby.json` holds one fixed invitation UUID in `id` and a private random 32-byte hex signing `key`. Keep both the file and the WebPs outside Git and public assets. A build without this file omits the portrait. The shared demo always omits it.

Sign in on the local 127.0.0.1 app first. For a new draft, open `/template?recommended=ruby-royale#ruby-<id>` on that host with the reserved UUID and select Ruby Royale once. The normal creation RPC still checks authentication and quota. Keep this setup link private. Reopen the draft through the dashboard. For an existing draft, bind its editor UUID instead before rebuilding. Remove the binding before deleting or replacing that invitation.

The editor and owner preview use the verified owner row. The guest page uses only the published snapshot. Matching pages receive signed frame paths valid for one hour. A copied path works until expiry even after unpublishing, and viewers can retain copies of displayed media. The URLs never belong in saved content or sharing metadata. Build the personal deployment locally with the ignored files present and verify the server output includes the binding and all 100 frames. A Git-only deployment omits them. To retire the animation, redeploy without the private directory and retain a local backup.

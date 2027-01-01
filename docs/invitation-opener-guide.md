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

Ruby Royale passes a glitter cover through `cover`. The shared opener owns session state, focus, dismissal and editor bypass. A tap or keyboard activation triggers `onCoverActivate` to start the selected music directly in the user gesture and play the muted, inline 8.79-second film once. Reduced motion omits the film. Escape and the editor bypass open silently. The play button can repeat the film independently of the music control. Names fade in at 2.2 seconds on phones. Playback failure, a 15-second timeout or normal completion restores the uploaded hero image or final frame. Only the couple’s names appear over the film. The date first appears on the calendar. The sealed envelope opens when the letter area reaches 34% from the top of the viewport. The flap lifts first, followed by a two-second card reveal. Scrolling back past 52% closes it again. Its editable greeting uses `hero.subtitle` in Wedding Details under Blessing, followed by the blessing message and signature.

Scrolling the full invitation showers fine gold glitter. Tapping the artwork scatters stars at the tap point. These short animations ignore links and controls, stop when idle, and stay off in the embedded editor and for reduced motion. Reduced motion also shows the letter immediately.

Every Ruby invitation currently continues from the dance into a scroll-controlled portrait made from the supplied 10-second stop-motion clip. Normal completion fades the final film frame into the hero over 850 ms and holds the photo for 1.5 seconds. The page then scrolls to the first frame only if the guest has stayed at the hero without scrolling. Playback errors, reduced motion and moving ahead manually prevent automatic scrolling. The last frame doubles as the static portrait in the embedded editor and reduced motion mode. Guests can scroll past either sequence without tapping a skip control.

The 100 numbered WebP files in `public/media/ruby-royale/assembly-v4` retain the 720 × 1280 original sample sequence except for slots 16–19. Those slots contain motion-compensated intermediate frames between the retained shots 15 and 20. Use the approved sequence for later exports to avoid restoring the removed close-up. Use a new directory for replacements because the player caches frame URLs. Keep the source MP4 outside the public bundle.

In Ruby Royale, **Wedding Details → Invitation** includes an optional Reception Date (`couple.receptionDate`, YYYY-MM-DD). Leave it blank or clear it to keep the original single-date layout. The demo uses the sample reception day. Saved invitations never infer one. The countdown still uses the wedding date. After editing, republish to update the same guest link.

The calendar turns four preceding months and sparkles on the selected days. Embedded editor previews and reduced motion go straight to the wedding month. Marriage and reception share a page when in the same month. Each gets a label and an all-day Google Calendar link for its own destination. A shared day has one marker and both entries. A reception in a different month gets a second static page. An invalid or earlier reception stays hidden with a warning in the editor and does not block publishing the wedding.

In **Venue**, **Same venue as marriage** defaults to on when a reception date is set. Both calendar entries follow changes to the main venue and guests see one map. Turn it off to enter the reception name, address and Google Maps link separately. The editor resolves the two pins independently and waits for pending lookups before publishing. A separate venue requires a valid reception date, name and location. Switching back to shared or clearing the reception date removes the override from the saved draft.

Each confirmed pin supplies the map query, directions destination and Google Calendar location. Calendar details include the venue text and directions. Without a pin the map searches the name and address. A supplied unresolved link remains the directions fallback. Check the pin before republishing, especially if a shortened link cannot be resolved.

When the final page turns, the surrounding paper and velvet dim for 2.8 seconds while the dates glow. A short glass bell sounds once with the glitter if the guest has music playing and Web Audio is available. Pausing the music also stops the bell. Scrolling back below 55% of the page turns allows another chime on the next reveal. The shadow never intercepts clicks or scrolling. Reduced motion and the embedded editor skip both effects.

The demo and all Ruby invitations use two temporary shared scroll portraits in The couple. Each five-second clip supplies 100 square 576 px WebPs under `public/media/ruby-royale/portraits-v2/{bride,groom}`. The source MP4s stay outside the project. Replace these personal sequences together with the assembly artwork before wider release. Portrait playback follows each face through the viewport and reverses on upward scroll. The editor, reduced motion and loading fallback use the uploaded Wedding Details photo or frame 80 if absent. The venue embeds Google Maps using valid coordinates or the venue name and address. Pasting a Google Maps link or decimal coordinate pair in Venue stores a confirmed pin in `venue.coordinates`. Ruby loads the pin automatically and passes the same pair to Get directions. Address searches still require Preview Google Map in the editor. A changed or removed link clears the previous pin. For an existing supported link without coordinates, use Find pin from link and republish. The signed-in resolver expands only allowlisted Google short links with a bounded redirect count and timeout. A camera center, a place name or an opaque ID alone cannot establish an exact pin. In that case paste the decimal coordinates of a dropped pin. Until then, address search and the supplied directions link can differ. The closing countdown and thank-you remain independently configurable.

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

### Temporary public animation

The demo and all Ruby invitations currently use the public sequence. Replace the personal artwork with generic frames before wider release. The earlier server-only binding does not control this public sequence.

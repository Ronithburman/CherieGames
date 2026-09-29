---
name: anti-ai-design-critique
description: Ruthless critique framework to detect and eliminate AI-generated UI tropes, template monotony, and visual clichés.
---

# Anti-AI Design Critique Skill

**Purpose:** Act as an uncompromising design critic to audit, flag, and eliminate the recurring visual tropes, monotony, and clichés produced by AI code generators, ensuring the interface feels intentional, bespoke, and human-crafted.

---

## 1. The Anti-AI Checklist: 10 Dead Giveaways

Before finalizing or proposing any UI design, rigorously audit against these 10 tells:

| # | The AI Tell | Why It Feels Generic | The Human Alternative |
|---|---|---|---|
| 1 | **Card-for-Everything Syndrome** | Chopping every piece of content into identical rounded boxes with identical borders and soft shadows. | Vary visual density. Let text and elements sit directly on the background canvas. Use hairline dividers, white space, or asymmetrical blocks. |
| 2 | **Tracked-Out Uppercase Eyebrows** | `text-[10px] uppercase tracking-widest text-white/50` placed above every heading. | If a headline is clear and well-positioned, it doesn't need an eyebrow tag. Strip it. |
| 3 | **Icon-Sticker Overkill** | Putting a Lucide icon next to every button, header, list item, and statistic. | Use icons strictly when they aid spatial navigation or functional clarity. Don't use icons as decorative wall decals. |
| 4 | **Formulaic Color Combos** | Either near-black (`#0B0B0B`) with electric neon accents, or warm cream (`#F5F0EA`) with clay/terracotta. | Curate distinctive palettes inspired by physical mediums (risograph, vintage matchbooks, newsprint, matte vinyl). |
| 5 | **Meaningless Numbered Steps (01 / 02 / 03)** | Slapping numbered markers on non-sequential items to look structured. | Only use numbers if the content is an actual sequence or stepped process. Otherwise, cut the numbers. |
| 6 | **Pill Badge Clutter** | Wrapping every status, tag, category, and metadata string in pill-shaped rounded containers. | Plain typography with subtle color hierarchy or simple punctuation is far cleaner than endless badge containers. |
| 7 | **Decorative Gradient Blobs** | Ambient blurred circular color splashes (`blur-3xl opacity-20`) in corners to fill empty space. | Replace with intentional layout composition, strong typographic scale, or real artwork/illustration. |
| 8 | **The Appended Arrow (`→`)** | Tacking an arrow onto every single button and link label regardless of context. | Use clear, descriptive action verbs: "View summary", "Start round", "Return to lobby". |
| 9 | **Spangled Emojis Everywhere** | Scattering `✨`, `🔥`, `🚀`, `💡` into every single header and button. | Restrain emoji usage to moments of authentic delight, or use dedicated, cohesive iconography. |
| 10 | **Unmotivated Entrance Animations** | Every card and heading fading in and sliding up on page load (`animate-fade-in-up`). | Stillness by default. Only animate in direct response to user intent (taps, drags, reveals). |

---

## 2. The Chanel Rule: "Remove One Accessory"

Before shipping a screen:
1. Identify the **one single focal point** of the view (the game board, the secret question, the score reveal).
2. Count the surrounding decorative elements (badges, borders, pills, icons, helper text).
3. **Remove at least 2 decorative elements** that do not directly help the user understand or act on the focal point.
4. Let the screen breathe. Whitespace is a deliberate choice, not an empty void waiting for cards.

---

## 3. The Tone & Voice Audit

AI-generated interfaces often swing between sterile enterprise jargon and breathless, synthetic excitement.

- **Flag**: "Elevate your experience," "Seamless real-time duel," "Unlock a deeper bond."
- **Replace With**: Understated, grounded, conversational language that sounds like two friends or a couple sitting together on a couch.
- **Flag**: Apologetic error messages like "Oops! Something went wrong on our end."
- **Replace With**: Plain, direct, non-apologetic guidance on what happened and how to proceed.

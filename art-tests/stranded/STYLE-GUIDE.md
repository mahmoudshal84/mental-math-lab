# Stranded: art style guide

Chosen Dec 18, 2026. Every Stranded image and sprite follows this guide.

## Reference images (this folder)
- `Test G - GPT Image 2.6 faceless.jpg`: the **master style reference** (key art).
- `Test I - reference test running pose.jpg`: the same two explorers in a new pose, made with Test G as the reference. This proves the characters stay the same from image to image.
- `Sheet - girl explorer.jpg` and `Sheet - boy explorer.jpg`: front, three-quarter, side and back views of the default characters. Use these as the reference for character work, sprites and loot.

## Model and settings
- Model: `openai/gpt-image-2.6-sunburst` through Vercel AI Gateway, endpoint `/v1/images/edits` with the reference image(s) as `images: [{ image_url }]`. Plain text-only scenes can use `/v1/images/generations`.
- Size 1536x1024 for scenes and sheets, 1024x1024 for single items. Quality `high`. The gateway returns PNG for edits (about 2.7 MB); convert to WebP for the site.
- Cost: roughly 4 to 6 cents per image.

## The fixed style line (add to every prompt)
> High-quality anime-style art for a cheerful, cozy space adventure video game for kids, drawn in a faceless character style. Clean line art, soft cel shading, polished professional illustration. Warm sunny daylight, soft pastel color palette, rounded friendly shapes, relaxing happy mood. No text, no logos, no watermark.

With a reference image, start with: "Using the attached image as the character and style reference: ... in the exact same art style ... Keep the outfit exactly as in the reference."

## Character rules (teacher, Dec 18; never break these)
- **Girls:** hijab that fully covers hair, ears and neck; lower-face niqab covering nose and mouth; loose, modest, long-sleeved clothing (loose knee-length or longer tunic over loose full-length trousers); shoes or boots, never bare feet; nothing tight.
- **Boys:** hood always up; ninja-style cloth face mask covering nose and mouth; loose full-length trousers; long sleeves.
- **Faceless:** no eyes, eyebrows or facial features. Prompt wording that works: "the small strip of skin visible between the head covering and the face veil is completely smooth and blank, with NO eyes, no eyebrows, no eyelashes and no facial features at all." Feelings come from body language, poses and effects (sparkles, sweat drops, little hearts).
- Outfits, colors, patterns, hijab and mask styles, armor and hats are options **within** these rules, never instead of them.
- Animals and critters are faceless too.

## Default characters
- **Girl explorer:** soft lavender hijab and matching lavender niqab; loose long-sleeved mint-and-cream knee-length tunic with cargo pockets over loose full-length mint trousers; sturdy cream explorer boots; brown backpack; glowing teal gadget bracelet.
- **Boy explorer:** mint-and-cream zip-up hooded explorer jacket, hood up; mint ninja-style cloth face mask; loose full-length mint cargo trousers; sturdy cream explorer boots; brown backpack; glowing teal gadget bracelet.
- Proportions: chibi-leaning (big head, short body, chunky boots). Good for small sprites.

## Palette
Sampled from the sheets: mint `#a8c697`, dark mint (boy's mask) `#778b78`, cream `#fbead6`, lavender `#e6a8dc`, boot tan `#b5967b`, sole brown `#826c63`. Approximate scene colors: teal glow `#5ff0e0`, sky blue `#6fb8f0`, blossom pink `#f6b3c8`, meadow green `#a6d86a`. Light backgrounds only: no dark space, no dark planets.

## Enemies and critters
- A mix of cute-but-tough robots and machines and faceless critters (blobs, slimes, puffballs, round beetles).
- Rounded shapes, pastel bodies with one bright accent color per enemy type, a soft glow core for robots.
- Mischievous, never scary: no teeth, claws, blood or angry faces. "Angry" = puffed up, shaking, steam puffs, red flashing light.
- Bosses: bigger, more detail, still round and friendly.

## Worlds
Landing Meadow, Puffcloud Isles, Sugarfrost, Tidepool Cove, Petalwood, Prism Canyon. Bright skies, fluffy clouds, oversized flowers, floating islands, soft ringed planets.

## Never
- Name real games, studios, franchises or artists in prompts.
- Text, logos or watermarks in images.
- Dark or gloomy scenes, bare feet, tight clothing, visible hair, ears or neck on girls, hood down on boys, any face features.

## Sprites (plan)
Detailed art goes on the title screen, mission intros, portraits, base and loot cards. In-game characters are small sprites cut from the sheets, animated by code (bob, squash, swing, hit flash). Layered art (body + outfit + hat) so loot can change the look.

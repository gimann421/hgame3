# Harper's Happy Bakes

A bakery game for iPad (works in any browser). It's for family use only.

- **Make your baker.** On the first visit you build a baker: skin, hair style and color, hat, apron, shirt, eyes and extras (glasses, freckles, mustache), plus a name. There's a 🎲 surprise button, and you can change your baker any time.
- **Run your bakery.** Customers (original little bears, cats and bunnies) come with orders. Each order shows what they want: the base, the frosting or sauce, the toppings and how many, and whether it needs baking.
- **Make it your way.** There are no fixed steps. Do things in any order, make mistakes, bake too long, add the wrong toppings. Nothing is ever "game over": you just get **1, 2 or 3 stars** for how close you got, and a friendly list of what was right and what was off.
- **Unlock more.** Stars unlock new recipes: cookies and cakes first, then pizza, donuts, sandwiches, ice cream sundae, pasta, waffles, sushi and pie.
- **Free Bake.** Make anything you like with no order, then tap 📸 or Done to save it.
- **Gallery.** Every served order and every free bake is saved to the in-game gallery (it stays on the iPad, not in Photos).

All characters, art and music are original and drawn or synthesized in code. None come from any film or app.

## Playing on an iPad

Open the game's web address in **Safari**, tap **Share**, then **Add to Home Screen**. It runs full screen and works offline after the first visit.

## Files

- `index.html`, `style.css`: page and look
- `js/data.js`: recipes, ingredients, colors, hair and hats. Add more here.
- `js/draw.js`: draws the baker, customers, dishes and toppings as SVG
- `js/audio.js`: sound effects and music from a small synthesizer
- `js/app.js`: how the game works (orders, scoring, saving, gallery)
- `manifest.webmanifest`, `sw.js`: make it installable and playable offline (bump `VERSION` in `sw.js` on every change that goes live)
- `make-icon.js`: redraws the icons

No build step. These are plain files.

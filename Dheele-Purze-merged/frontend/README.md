# Dheele Purze – frontend

    npm install
    npm run dev

Demo OTP: 123456

## Look & feel
- **Light theme**: warm off-white + deep teal. **Dark theme**: near-black + amber. Toggle with the moon/sun button
  (saved in the browser, also available on the sign-in screen).
- All colours live as CSS variables in `src/index.css` (`:root[data-theme='light' | 'dark']`). Change a colour once, it
  changes everywhere.
- Hindi is used only on the labels people tap most (Search / खोजें, View Details / देखें, Call / कॉल, Add Product, Stock
  confirmation, Buyer / Seller ...). Everything else is English. The **EN / हिं** switch in the top bar flips those
  labels between "English / हिंदी" and Hindi only.
- Product photos are in `public/parts/` (a light and a dark version of each). Categories without a photo show an icon tile.

## Demo buttons on the sign-in screen
"Demo Buyer" and "Demo Retailer" sign in with seeded accounts. Create them once from the backend folder:

    cd ../backend
    npm run seed

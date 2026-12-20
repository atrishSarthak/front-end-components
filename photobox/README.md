# Photo box

A frosted cover and paper box. Hover or tap to slide it open and fan out three prints, click a print
to enlarge it, click anywhere to put it back. Next.js + Tailwind + framer-motion.

```
npm install
npm run dev
```

The component is `src/components/ui/photo-box.tsx`, kept as installed from
[EasyUI](https://easyui.site): `npx shadcn@latest add Surajmaurya1/easyui/photo-box`.

To use your own photos, put up to three in `public/` and pass them in `src/app/page.tsx`:

```tsx
<PhotoBox prints={[{ id: "one", title: "One", caption: "First photo", src: "/one.jpg" }]} />
```

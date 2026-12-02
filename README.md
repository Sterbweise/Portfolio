# kchndz.dev, minimal

One page, terminal styled: work, education, projects, awards, contact.
Astro 7, no client framework, Martian Mono self-hosted through Astro's font API.

```sh
npm install
npm run dev      # http://localhost:4321
npm run build    # static output in dist/
```

Content lives in plain data files:

- `src/data/experience.ts`, `education.ts`, `achievements.ts`, `site.ts`, `about.ts`
- `src/content/projects/*.md` (only the frontmatter is used)

Styles: `src/styles/tokens.css` (colours, type, spacing), `base.css`, `page.css`.

Note: on an NTFS drive mounted with the ntfs3 `ads` option, Vite resolves
`astro:*` imports as file streams and the build fails. Mount without `ads`,
or work from an ext4/btrfs checkout.

# DeepCanopy Studio

Independent static-site migration preview for the existing Adobe Portfolio website. The original domain and DNS are not changed. This is a reconstructed design, not a faithful export: original photos, articles, CV, award wording, and exact layout must be recovered and verified before launch. The four film IDs are carried over from prior project notes; verify the actual titles and embeds.

## Preview
In GitHub Settings → Pages, choose Deploy from a branch, main, / (root), and Save. Expected preview: https://geologyin5.github.io/deep-canopy-studio/ . Do not configure a custom domain yet. The preview is marked noindex until migration is approved.

## Recover the existing site
Run the Capture Adobe Portfolio workflow manually (if installed) while the old site is still live. Download its archive and retain it privately. It captures public pages, rendered HTML, images and screenshots for reconstruction; it is not an editable Adobe backup. Alternatively use a local HTTrack or SingleFile capture. Do not cancel Adobe until the migration has been verified.

## Restore gallery photos
Place owned web-sized images in assets/photos/. Update assets/gallery.json: each entry is an object with src (full image relative to root), optional thumb (smaller image), alt (descriptive text), and caption. For example: {"src":"assets/photos/example.jpg","alt":"Describe the photograph","caption":"Original caption"}. Keep original RAW/full-resolution photographs separately. Do not commit confidential or unpublished material to this public repo.

## Launch checklist
- Restore the original pages, photos, captions, films, and links.
- Test desktop and mobile navigation, galleries and external embeds.
- Map original Adobe URL slugs and add redirects/aliases as needed.
- Remove preview notices, noindex meta tags and robots restriction when ready.
- Configure the custom domain in GitHub Pages only after review, and follow GitHub's DNS instructions without changing the observatory subdomain.

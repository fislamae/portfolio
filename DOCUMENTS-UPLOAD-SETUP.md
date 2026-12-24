# Private Documents Upload System

This feature is isolated on branch `feature/documents-upload-system`. It does not change the live portfolio homepage or its main branch.

## What it provides
- Private upload portal at `/documents-upload.html`
- Upload from Android/iPhone file picker or desktop
- PDF, JPG/JPEG, PNG, DOC/DOCX, XLS/XLSX, PPT/PPTX and TXT
- 25 MB per-file limit
- Private R2 storage, authenticated file listing and download
- No GitHub token or storage credential in browser code

## One-time Cloudflare setup required
GitHub Pages cannot safely receive private uploads by itself. Deploy the Worker and bind a private R2 bucket.

1. In Cloudflare, create an R2 bucket named `fakhrul-private-documents`. Keep public access disabled.
2. Create a Worker named `fakhrul-documents-api` and deploy `cloudflare/worker.js`.
3. Add an R2 binding named `DOCS` pointing to `fakhrul-private-documents`.
4. Add Worker secret `ADMIN_PASSWORD` with a long, unique password. Do not put it in GitHub or the HTML.
5. The Worker allows requests only from `https://fislamae.github.io`. If you use a custom domain later, update the `ORIGIN` constant and redeploy.
6. Open `https://fislamae.github.io/portfolio/documents-upload.html`. Enter the Worker URL and the admin password.

## Important deployment note
This repository is hosted under the project path `/portfolio/`; the upload page will be available only after this branch is merged/deployed to the Pages publishing branch. The API Worker must be deployed separately in Cloudflare. Until both are deployed, the upload interface is a prepared feature, not a working live upload service.

## Security notes
- R2 bucket must remain private.
- Keep the Worker admin password secret and unique.
- Do not add API keys, GitHub tokens or passwords to the website source.
- This initial version intentionally has no public listing and no delete action.

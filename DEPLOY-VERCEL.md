# Docker on Vercel

The public storefront uses the existing Vercel project `ray-atelier`, and the API uses `ray-atelier-backend`. Both repositories select Vercel's Container runtime in `vercel.json`. No paid plan upgrade is required by this configuration.

| Project | Container file | Production variable |
| --- | --- | --- |
| Frontend | `Dockerfile.vercel` | `PORT=3000`, `BACKEND_URL=https://ray-atelier-backend.vercel.app` |
| Backend | `Dockerfile` | `PORT=4000`, `APP_URL=https://ray-atelier-lake.vercel.app`, existing secret `DATABASE_URL` |

Vercel's routing port must be configured with its project environment variable; the Dockerfile's `EXPOSE` alone does not set the platform routing port.

Frontend API rewrites are compiled during the image build. `Dockerfile.vercel` defaults to the public Vercel API origin so a cloud build never retains Compose's internal `backend` host. Credentials must stay in the platform environment, never build arguments or image layers.

Use a staged production deployment (`vercel deploy --prod --skip-domain`) to check the image before assigning the production domain. Verify health through the public frontend URL and test demo login/logout after promotion. Existing Neon data must not be reset or seeded again.

The generic `Dockerfile`, `compose.yaml` and `DOCKER.md` remain available for local Docker and Render. Vercel runs HTTP containers as autoscaling Functions rather than a Compose stack; persistent sessions and uploads remain in PostgreSQL. Container runtime is currently Beta and follows Vercel Functions quotas.

References:
- https://vercel.com/docs/functions/runtimes/container
- https://vercel.com/kb/guide/migrate-render-to-vercel

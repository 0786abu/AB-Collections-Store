# Docker deployment

The same application image runs Next.js and the three separate workers. Redis 8 stores cache and queues in a persistent named volume. MongoDB remains external and must support transactions.

Keep the existing secrets in .env.local. They are injected at runtime and excluded from the image.

If MongoDB runs on the host machine, replace localhost in MONGODB_URI with host.docker.internal. Keep your Atlas connection unchanged when using Atlas. There is no SQL dependency in this project.

Set APP_ORIGIN to the address used to open the shop. Local production containers require HTTPS for the existing secure session cookies. Use an HTTPS reverse proxy or tunnel for authenticated local testing.

Build and start using the following command. The env-file flag also supplies the Stripe public key during the build.

```sh
docker compose --env-file .env.local up -d --build
docker compose logs -f web email-worker order-worker cart-worker
docker compose down
```

Stop existing host workers before enabling their Docker equivalents. Free port 3000 before starting the web container.

Redis is reachable internally at redis:6379 and is not published publicly. Existing host Redis data is not automatically imported. The named volume preserves container Redis data across restarts and rebuilds. Avoid docker compose down -v unless intentionally deleting that data.

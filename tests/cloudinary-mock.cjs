const { Writable } = require('node:stream');
const { appendFileSync, existsSync, readFileSync } = require('node:fs');
const path = require('node:path');
const { v2: cloudinary } = require('cloudinary');

const directory = process.env.AUTH_TEST_CLOUDINARY_DIR;
if (!directory || process.env.CLOUDINARY_CLOUD_NAME !== 'auth-test') {
  throw new Error('Cloudinary mock is only for isolated authentication tests');
}
const log = path.join(directory, 'cloudinary-events.jsonl');
function controls() {
  const file = path.join(directory, 'cloudinary-controls.json');
  return existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {};
}

cloudinary.uploader.upload_stream = (options, callback) => {
  const chunks = [];
  return new Writable({
    write(chunk, _encoding, done) {
      chunks.push(Buffer.from(chunk));
      done();
    },
    final(done) {
      const image = Buffer.concat(chunks);
      const settings = controls();
      appendFileSync(
        log,
        JSON.stringify({
          operation: settings.failUpload ? 'failed-upload' : 'upload',
          publicId: options.public_id,
          format: options.format,
          resourceType: options.resource_type,
          overwrite: options.overwrite,
          webp: image.subarray(8, 12).toString() === 'WEBP',
        }) + '\n',
      );
      done();
      function finish() {
        if (settings.failUpload)
          return callback({ message: 'Simulated upload failure', http_code: 503 });
        callback(undefined, {
          public_id: options.public_id,
          secure_url: `https://res.cloudinary.com/auth-test/image/upload/v1/${options.public_id}.webp`,
        });
      }
      if (!settings.holdUpload) return finish();
      const started = Date.now();
      const timer = setInterval(() => {
        if (
          existsSync(path.join(directory, 'cloudinary-release')) ||
          Date.now() - started > 10000
        ) {
          clearInterval(timer);
          finish();
        }
      }, 25);
    },
  });
};

cloudinary.uploader.destroy = async (publicId, options) => {
  appendFileSync(
    log,
    JSON.stringify({ operation: 'destroy', publicId, invalidate: options.invalidate }) + '\n',
  );
  return { result: 'ok' };
};

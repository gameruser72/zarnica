module.exports = {
  apps: [
    {
      name: 'Zarnica Frontend',
      script: 'npx',
      args: 'vite preview --port 41009',
      cwd: '/root/Sites/zarnica',
      env: {
        NODE_ENV: 'production',
      },
      log_file: '/root/Sites/zarnica/logs/frontend.log',
      error_file: '/root/Sites/zarnica/logs/frontend-error.log',
      out_file: '/root/Sites/zarnica/logs/frontend-out.log',
      time: true,
    },
    {
      name: 'Zarnica Backend',
      script: 'node',
      args: 'dist/index.js',
      cwd: '/root/Sites/zarnica/server',
      env: {
        NODE_ENV: 'production',
        PORT: 41010,
      },
      log_file: '/root/Sites/zarnica/logs/backend.log',
      error_file: '/root/Sites/zarnica/logs/backend-error.log',
      out_file: '/root/Sites/zarnica/logs/backend-out.log',
      time: true,
    },
  ],
};

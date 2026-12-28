# Indian Landlord

can u Build you build an https://www.99acres.com/ with all features

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://india-home-quest.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/50ac5413-f463-41e3-a787-00e358fcf156).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

## Deploy to Hostinger

Lovable already syncs project changes to this repository's `main` branch. To deploy
those changes automatically, create a Node.js web app in Hostinger hPanel and connect
it to this repository's `main` branch. Enable automatic deployment on Git pushes.

Use the repository root as the app directory, run `npm install` to install
dependencies, `npm run build` to build, and `node .output/server/index.mjs` to start
the app. The production build targets Node.js; Lovable's preview build keeps its
platform-specific target. Configure any required production environment variables
in Hostinger hPanel, not in source control.

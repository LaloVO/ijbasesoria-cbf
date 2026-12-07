# Welcome to your Lovable project

## Project info

**URL**: https://lovable.dev/projects/REPLACE_WITH_PROJECT_ID

## How can I edit this code?

There are several ways of editing your application.

**Use Lovable**

Simply visit the [Lovable Project](https://lovable.dev/projects/REPLACE_WITH_PROJECT_ID) and start prompting.

Changes made via Lovable will be committed automatically to this repo.

**Use your preferred IDE**

If you want to work locally using your own IDE, you can clone this repo and push changes. Pushed changes will also be reflected in Lovable.

The only requirement is having Node.js & npm installed - [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating)

Follow these steps:

```sh
# Step 1: Clone the repository using the project's Git URL.
git clone <YOUR_GIT_URL>

# Step 2: Navigate to the project directory.
cd <YOUR_PROJECT_NAME>

# Step 3: Install the necessary dependencies.
npm i

# Step 4: Start the development server with auto-reloading and an instant preview.
npm run dev
```

**Edit a file directly in GitHub**

- Navigate to the desired file(s).
- Click the "Edit" button (pencil icon) at the top right of the file view.
- Make your changes and commit the changes.

**Use GitHub Codespaces**

- Navigate to the main page of your repository.
- Click on the "Code" button (green button) near the top right.
- Select the "Codespaces" tab.
- Click on "New codespace" to launch a new Codespace environment.
- Edit files directly within the Codespace and commit and push your changes once you're done.

## What technologies are used for this project?

This project is built with:

- Vite
- TypeScript
- React
- shadcn-ui
- Tailwind CSS

## How can I deploy this project?

Vercel

## Google Ads (conversiones)

El sitio carga la etiqueta de Google (gtag.js) con la cuenta de Google Ads de su dueño en todas las páginas y envía su
conversión cuando alguien contacta: cada formulario enviado con éxito a CBF y el primer clic de la visita en WhatsApp a
un número, en un teléfono o en un correo. Es el paquete `google-ads` 1.0.0: `src/lib/googleAds.ts`, igual en todos los
sitios y descrito en `CBF-Sites/capability-packs/google-ads/`.

Sin cuenta conectada todavía: no se carga nada hasta conectar la de Betsabee.

Para conectar la cuenta, del correo de Google Ads «te ha enviado una etiqueta de seguimiento de conversiones» se toman
el ID (`AW-…`, el de `gtag('config', 'AW-…')`) y la etiqueta de la acción (lo que sigue a la barra en
`'send_to': 'AW-…/<etiqueta>'`). Van en el entorno del despliegue (`VITE_GOOGLE_ADS_ID` y `VITE_GOOGLE_ADS_CONVERSION_LABEL`) o en `SITE_GOOGLE_ADS_ID` y `SITE_GOOGLE_ADS_CONVERSION_LABEL` de `src/lib/tracking.ts`, junto con la cuenta esperada de `tests/tracking.test.ts`. El entorno, si define el ID, manda.

Pruebas: `npm test`.

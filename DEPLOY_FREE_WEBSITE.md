# How to Publish Perfect Diary as a Free Multi-Device Website ($0)

Follow these two short steps to get a **free live website link** (e.g., `https://YOUR-USERNAME.github.io/perfect-diary/`) that works on **Mac, iPad, iPhone, and for your friends**—with every person's diary stored 100% privately inside **their own Google Drive**.

---

## Step 1 — Create a Free Google Drive Sign-In Key (No Credit Card Needed)

1. Go to [Google Cloud Console](https://console.cloud.google.com/) and sign in with your Google account.
2. Click the project dropdown at the top → **New Project** → name it `Perfect Diary` → **Create** (select it once created).
3. In the left sidebar, go to **APIs & Services → Library**:
   - Search for **Google Drive API** → click it → click **Enable**.
4. In the left sidebar, go to **Google Auth Platform** (or **APIs & Services → OAuth consent screen**):
   - Choose **External** → enter App name `Perfect Diary` and your email → **Save**.
   - Under **Data Access / Scopes**, add `.../auth/drive.file` *(only accesses files created by Perfect Diary—never sees the rest of anyone's Drive!)*.
   - Under **Audience / Test Users**, click **Add Users** and add your own email + your friends' Gmail addresses (up to 100 free users—no Google review needed!).
5. Go to **Clients** (or **Credentials → + Create Credentials → OAuth client ID**):
   - Application type: **Web application**
   - Name: `Perfect Diary Web`
   - Under **Authorized JavaScript origins**, add:
     - `http://localhost:5173` *(so you can also test locally)*
     - `https://YOUR-GITHUB-USERNAME.github.io` *(replace with your GitHub username)*
   - Click **Create** and copy the **Client ID** (looks like `1234567890-xxxx.apps.googleusercontent.com`).

---

## Step 2 — Publish Free on GitHub Pages

1. Create a new GitHub repository (e.g. `perfect-diary`) on [github.com/new](https://github.com/new).
2. In your Mac Terminal inside the `Perfect Diary` folder, push your code:
   ```bash
   git init
   git add .
   git commit -m "Initial Perfect Diary release"
   git branch -M main
   git remote add origin https://github.com/YOUR-GITHUB-USERNAME/perfect-diary.git
   git push -u origin main
   ```
   *(Your personal `diary-data/` folder and `.perfect-diary-config.json` are automatically ignored by `.gitignore`—they are never uploaded to GitHub!)*
3. In your GitHub repository page on the web:
   - Go to **Settings → Secrets and variables → Actions → New repository secret**:
     - Name: `VITE_GOOGLE_CLIENT_ID`
     - Secret: *(paste the Client ID you copied in Step 1)*
   - Go to **Settings → Pages**:
     - Under **Build and deployment → Source**, choose **GitHub Actions**.
4. Go to the **Actions** tab (or push any small commit) — within ~1 minute, your live website URL (`https://YOUR-GITHUB-USERNAME.github.io/perfect-diary/`) is ready!

---

## Step 3 — Use Like a Native App on iPad & iPhone

1. Open your website link in **Safari** on your iPad or iPhone.
2. Tap the **Share** button → **Add to Home Screen** → name it `Perfect Diary`.
3. Tap the new app icon on your Home Screen, click **Sign in with Google Drive**, and start writing, adding photos from your iPad camera roll, or using voice-to-text!
4. Everything saves straight into **`My Drive / Perfect Diary`** (and if Google Drive for Desktop is running on your Mac, it automatically syncs down to your Mac too!).

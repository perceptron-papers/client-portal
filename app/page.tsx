"use client";

import { useCallback, useEffect, useState } from "react";

// Client accounts run on floo's sign-in service at /api/auth on this same
// host (Better Auth); the browser talks to it directly, then hands this
// app the short-lived token from /api/auth/token with each API call.

type FileItem = { id: string; project: string; name: string; size: number; created_at: string };

const AUTH = "/api/auth";

async function authCall<T>(path: string, body?: unknown): Promise<T> {
  const res = await fetch(`${AUTH}${path}`, {
    method: body === undefined ? "GET" : "POST",
    headers: body === undefined ? undefined : { "content-type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
    credentials: "same-origin",
  });
  const text = await res.text();
  let parsed: unknown = null;
  try {
    parsed = text ? JSON.parse(text) : null;
  } catch {
    parsed = null;
  }
  if (!res.ok) throw new Error((parsed as { message?: string } | null)?.message || `auth ${res.status}`);
  return parsed as T;
}

async function readerToken(): Promise<string> {
  const { token } = await authCall<{ token: string }>("/token");
  return token;
}

export default function Home() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [user, setUser] = useState<{ email: string } | null>(null);
  const [files, setFiles] = useState<FileItem[]>([]);
  const [project, setProject] = useState("Project One");
  const [message, setMessage] = useState("");

  const loadFiles = useCallback(async () => {
    const token = await readerToken();
    const res = await fetch("/api/files", { headers: { authorization: `Bearer ${token}` } });
    if (!res.ok) throw new Error(`list ${res.status}`);
    const data = (await res.json()) as { files: FileItem[] };
    setFiles(data.files);
  }, []);

  useEffect(() => {
    authCall<{ user?: { email: string } } | null>("/get-session")
      .then((s) => {
        if (s?.user) {
          setUser(s.user);
          void loadFiles();
        }
      })
      .catch(() => undefined);
  }, [loadFiles]);

  async function signUp() {
    try {
      await authCall("/sign-up/email", { name: name || email.split("@")[0], email, password });
      setMessage("Signed up. Now sign in.");
    } catch (e) {
      setMessage(String(e));
    }
  }

  async function signIn() {
    try {
      await authCall("/sign-in/email", { email, password });
      setUser({ email });
      await loadFiles();
      setMessage("Signed in.");
    } catch (e) {
      setMessage(String(e));
    }
  }

  async function upload(form: FormData) {
    try {
      const token = await readerToken();
      const res = await fetch("/api/files", { method: "POST", headers: { authorization: `Bearer ${token}` }, body: form });
      if (!res.ok) throw new Error(`upload ${res.status}`);
      await loadFiles();
      setMessage("Uploaded.");
    } catch (e) {
      setMessage(String(e));
    }
  }

  async function download(id: string, filename: string) {
    const token = await readerToken();
    const res = await fetch(`/api/files/${id}/download`, { headers: { authorization: `Bearer ${token}` } });
    if (!res.ok) {
      setMessage(`download ${res.status}`);
      return;
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <main>
      <h1>Client Portal Bench</h1>
      <p>Each client sees only their own project files.</p>
      {!user ? (
        <section>
          <div>
            <input placeholder="Name" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div>
            <input placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div>
            <input placeholder="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>
          <button onClick={signUp}>Sign up</button>{" "}
          <button onClick={signIn}>Sign in</button>
        </section>
      ) : (
        <section>
          <p>Signed in as {user.email}</p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void upload(new FormData(e.currentTarget));
            }}
          >
            <input name="project" value={project} onChange={(e) => setProject(e.target.value)} />
            <input name="file" type="file" required />
            <button type="submit">Upload</button>
          </form>
          <ul>
            {files.map((f) => (
              <li key={f.id}>
                {f.project} / {f.name} ({f.size} bytes){" "}
                <button onClick={() => void download(f.id, f.name)}>Download</button>
              </li>
            ))}
          </ul>
        </section>
      )}
      <p>{message}</p>
    </main>
  );
}

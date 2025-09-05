import { useEffect, useMemo, useState } from "react";
import {
  initializeApp
} from "firebase/app";
import {
  getFirestore,
  collection,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  orderBy,
  serverTimestamp
} from "firebase/firestore";

// ✅ Replace with your Firebase config
const firebaseConfig = {
  apiKey: "AIzaSyBEHHFTHt3FZhWFD6CRM3-rvxdEtCJAX0Q",
  authDomain: "fir-e33ae.firebaseapp.com",
  projectId: "fir-e33ae",
  storageBucket: "fir-e33ae.firebasestorage.app",
  messagingSenderId: "50281500796",
  appId: "1:50281500796:web:7892ceb06b2fe5018039f9",
  measurementId: "G-CJJVZ2ZCKE"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

// 🔹 Small reusable UI components
const Input = ({ label, ...props }) => (
  <label className="block mb-3">
    <span className="block text-sm font-medium text-gray-700">{label}</span>
    <input
      className="mt-1 w-full rounded-xl border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
      {...props}
    />
  </label>
);

const Textarea = ({ label, ...props }) => (
  <label className="block mb-3">
    <span className="block text-sm font-medium text-gray-700">{label}</span>
    <textarea
      className="mt-1 w-full rounded-xl border border-gray-300 px-3 py-2 h-36 resize-vertical focus:outline-none focus:ring-2 focus:ring-indigo-500"
      {...props}
    />
  </label>
);

const Button = ({ children, variant = "primary", className = "", ...props }) => {
  const styles =
    variant === "primary"
      ? "bg-indigo-600 hover:bg-indigo-700 text-white"
      : variant === "ghost"
      ? "bg-white hover:bg-gray-50 text-gray-700 border"
      : "bg-gray-100 hover:bg-gray-200 text-gray-800";
  return (
    <button
      className={`rounded-xl px-4 py-2 transition shadow-sm ${styles} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
};

// 🔹 Modal for creating/editing posts
const Modal = ({ open, title, onClose, children }) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-2xl rounded-2xl bg-white p-5 shadow-xl">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-lg font-semibold">{title}</h3>
          <button onClick={onClose} aria-label="Close" className="text-gray-500 hover:text-gray-800">✕</button>
        </div>
        {children}
      </div>
    </div>
  );
};

// 🔹 Each post card
const PostCard = ({ post, onEdit, onDelete }) => {
  const created = post.createdAt?.toDate?.() || new Date();
  const date = created.toLocaleString();
  return (
    <article className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm transition hover:shadow-md">
      <header className="mb-3">
        <h3 className="text-xl font-semibold text-gray-900">{post.title}</h3>
        <p className="text-sm text-gray-500">By {post.author || "Anonymous"} • {date}</p>
      </header>
      <p className="whitespace-pre-wrap text-gray-800">{post.content}</p>
      <footer className="mt-4 flex gap-2">
        <Button variant="ghost" onClick={() => onEdit(post)}>Edit</Button>
        <Button variant="secondary" className="bg-rose-100 hover:bg-rose-200" onClick={() => onDelete(post.id)}>Delete</Button>
      </footer>
    </article>
  );
};

export default function App() {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  // Modal state
  const [isOpen, setIsOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  // Form fields
  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [content, setContent] = useState("");

  // 🔹 Live Firestore subscription
  useEffect(() => {
    const q = query(collection(db, "posts"), orderBy("createdAt", "desc"));
    const unsub = onSnapshot(q, (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      setPosts(list);
      setLoading(false);
    });
    return () => unsub();
  }, []);

  const filtered = useMemo(() => {
    const s = search.trim().toLowerCase();
    if (!s) return posts;
    return posts.filter(
      (p) => p.title?.toLowerCase().includes(s) || p.content?.toLowerCase().includes(s) || p.author?.toLowerCase().includes(s)
    );
  }, [posts, search]);

  const resetForm = () => {
    setTitle("");
    setAuthor("");
    setContent("");
    setEditing(null);
  };

  const openCreate = () => {
    resetForm();
    setIsOpen(true);
  };

  const openEdit = (post) => {
    setEditing(post);
    setTitle(post.title || "");
    setAuthor(post.author || "");
    setContent(post.content || "");
    setIsOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) {
      alert("Title and content are required.");
      return;
    }

    try {
      if (editing) {
        await updateDoc(doc(db, "posts", editing.id), {
          title: title.trim(),
          author: author.trim() || "Anonymous",
          content: content.trim(),
          updatedAt: serverTimestamp(),
        });
      } else {
        await addDoc(collection(db, "posts"), {
          title: title.trim(),
          author: author.trim() || "Anonymous",
          content: content.trim(),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      setIsOpen(false);
      resetForm();
    } catch (err) {
      console.error(err);
      alert("Failed to save post. Check console.");
    }
  };

  const handleDelete = async (id) => {
    if (!confirm("Delete this post?")) return;
    try {
      await deleteDoc(doc(db, "posts", id));
    } catch (err) {
      console.error(err);
      alert("Failed to delete. Check console.");
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-indigo-50 to-white">
      <div className="mx-auto max-w-5xl px-4 py-6">
        {/* Top bar */}
        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">⚡ SwiftBlog</h1>
            <p className="text-sm text-gray-600">Create • Read • Update • Delete — in minutes</p>
          </div>
          <div className="flex gap-2">
            <input
              placeholder="Search posts..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full sm:w-64 rounded-xl border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <Button onClick={openCreate}>New Post</Button>
          </div>
        </div>

        {/* Content */}
        {loading ? (
          <div className="grid place-items-center py-24 text-gray-600">Loading posts…</div>
        ) : filtered.length === 0 ? (
          <div className="grid place-items-center rounded-2xl border border-dashed p-10 text-center text-gray-600">
            <p className="mb-3">No posts yet. Create your first one!</p>
            <Button onClick={openCreate}>Create Post</Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {filtered.map((post) => (
              <PostCard key={post.id} post={post} onEdit={openEdit} onDelete={handleDelete} />
            ))}
          </div>
        )}

        <footer className="mt-10 text-center text-xs text-gray-500">
          Built fast with React + Firebase. Mobile-first, responsive UI.
        </footer>
      </div>

      {/* Create / Edit Modal */}
      <Modal open={isOpen} title={editing ? "Edit Post" : "New Post"} onClose={() => setIsOpen(false)}>
        <form onSubmit={handleSubmit}>
          <Input label="Title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} placeholder="Post title" />
          <Input label="Author" value={author} onChange={(e) => setAuthor(e.target.value)} maxLength={40} placeholder="Your name" />
          <Textarea label="Content" value={content} onChange={(e) => setContent(e.target.value)} placeholder="Write your blog post…" />
          <div className="mt-4 flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setIsOpen(false)}>Cancel</Button>
            <Button type="submit">{editing ? "Save Changes" : "Publish"}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

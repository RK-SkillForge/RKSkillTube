"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { ROUTES } from "@/lib/constants";
import { authApi } from "@/services/api";

export default function ProfilePage() {
  const { user, isAuthenticated, initialized, setUser } = useAuth();

  const [fullName, setFullName] = useState("");
  const [bio, setBio] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [profileMsg, setProfileMsg] = useState<string | null>(null);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [pwMsg, setPwMsg] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      setFullName(user.full_name);
      setBio(user.bio ?? "");
      setAvatarUrl(user.avatar_url ?? "");
    }
  }, [user]);

  if (!initialized) {
    return <p className="text-sm text-slate-400">Loading profile...</p>;
  }

  if (!isAuthenticated || !user) {
    return (
      <div className="glass-panel mx-auto max-w-lg rounded-2xl p-8 text-center">
        <h1 className="text-xl font-bold text-white">Sign in required</h1>
        <p className="mt-2 text-sm text-slate-400">
          Please log in to manage your profile and password settings.
        </p>
        <Link
          href={ROUTES.LOGIN}
          className="mt-5 inline-block rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 px-5 py-2.5 text-sm font-semibold text-white"
        >
          Go to Login
        </Link>
      </div>
    );
  }

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileMsg(null);
    try {
      const updated = await authApi.updateProfile({
        full_name: fullName,
        bio: bio || null,
        avatar_url: avatarUrl || null,
      });
      setUser(updated);
      setProfileMsg("Profile updated successfully.");
    } catch (err) {
      setProfileMsg(err instanceof Error ? err.message : "Failed to update profile");
    }
  };

  const handlePasswordSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwMsg(null);
    try {
      await authApi.changePassword({
        current_password: currentPassword,
        new_password: newPassword,
      });
      setCurrentPassword("");
      setNewPassword("");
      setPwMsg("Password updated successfully.");
    } catch (err) {
      setPwMsg(err instanceof Error ? err.message : "Failed to change password");
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Profile &amp; Security</h1>
        <p className="mt-1 text-sm text-slate-400">
          Manage your public learner identity and account credentials.
        </p>
      </div>

      {/* Profile Form */}
      <form
        onSubmit={handleProfileSave}
        className="glass-panel space-y-4 rounded-2xl p-6"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-white">Public Profile</h2>
          <span className="rounded-full border border-indigo-400/30 bg-indigo-500/15 px-2.5 py-0.5 font-mono text-[11px] text-indigo-300">
            Role: {user.role}
          </span>
        </div>

        <div>
          <label className="mb-1.5 block text-xs text-slate-300">Full Name</label>
          <input
            type="text"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="h-10 w-full rounded-xl border border-white/[0.08] bg-[#181C24] px-3.5 text-sm text-white outline-none focus:border-indigo-500"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs text-slate-300">Avatar URL</label>
          <input
            type="url"
            value={avatarUrl}
            onChange={(e) => setAvatarUrl(e.target.value)}
            placeholder="https://..."
            className="h-10 w-full rounded-xl border border-white/[0.08] bg-[#181C24] px-3.5 text-sm text-white outline-none focus:border-indigo-500"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs text-slate-300">Bio</label>
          <textarea
            rows={3}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Systems engineer learning distributed databases..."
            className="w-full rounded-xl border border-white/[0.08] bg-[#181C24] p-3.5 text-sm text-white outline-none focus:border-indigo-500"
          />
        </div>

        {profileMsg && (
          <p className="text-xs text-emerald-400">{profileMsg}</p>
        )}

        <button
          type="submit"
          className="rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 px-5 py-2.5 text-xs font-semibold text-white"
        >
          Save Profile
        </button>
      </form>

      {/* Password Form */}
      <form
        onSubmit={handlePasswordSave}
        className="glass-panel space-y-4 rounded-2xl p-6"
      >
        <h2 className="text-base font-semibold text-white">Change Password</h2>

        <div>
          <label className="mb-1.5 block text-xs text-slate-300">
            Current Password
          </label>
          <input
            type="password"
            required
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            className="h-10 w-full rounded-xl border border-white/[0.08] bg-[#181C24] px-3.5 text-sm text-white outline-none focus:border-indigo-500"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs text-slate-300">
            New Password (min 8 chars)
          </label>
          <input
            type="password"
            required
            minLength={8}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            className="h-10 w-full rounded-xl border border-white/[0.08] bg-[#181C24] px-3.5 text-sm text-white outline-none focus:border-indigo-500"
          />
        </div>

        {pwMsg && <p className="text-xs text-emerald-400">{pwMsg}</p>}

        <button
          type="submit"
          className="rounded-xl border border-white/10 bg-[#181C24] px-5 py-2.5 text-xs font-semibold text-white hover:border-indigo-500/40"
        >
          Update Password
        </button>
      </form>
    </div>
  );
}

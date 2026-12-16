"use client";

import {
  useEffect,
  useState,
  type FormEvent
} from "react";

import {
  ChevronDown,
  UserRound,
  KeyRound,
  LogOut,
  Eye,
  EyeOff,
  X
} from "lucide-react";

type User = {
  id: string;
  name: string;
  email: string;
  role: string;
};

type Props = {
  api: (
    path: string,
    options?: RequestInit
  ) => Promise<any>;
  onLogout: () => void;
};

export default function AdminProfile({
  api,
  onLogout
}: Props) {

  const [user, setUser] =
    useState<User | null>(null);

  const [menu, setMenu] = useState(false);

  const [modal, setModal] =
    useState<"profile" | "password" | null>(null);

  const [name, setName] = useState("");
  const [current, setCurrent] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [visible, setVisible] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {

    let active = true;

    api("/auth/me")
      .then(data => {
        if (active) {
          setUser(data);
          setName(data.name);
        }
      })
      .catch(reason => {
        if (active) {
          setError(
            reason instanceof Error
              ? reason.message
              : "No se pudo cargar el perfil"
          );
        }
      });

    return () => {
      active = false;
    };

  }, [api]);

  useEffect(() => {

    function escape(event: KeyboardEvent) {
      if (event.key === "Escape" && !saving) {
        setMenu(false);
        setModal(null);
        setCurrent("");
        setPassword("");
        setConfirmation("");
        setVisible(false);
      }
    }

    window.addEventListener("keydown", escape);

    return () => {
      window.removeEventListener("keydown", escape);
    };

  }, [saving]);

  function openModal(
    type: "profile" | "password"
  ) {

    setMenu(false);
    setModal(type);
    setName(user?.name || "");
    setCurrent("");
    setPassword("");
    setConfirmation("");
    setVisible(false);
    setError("");
    setMessage("");
  }

  function closeModal() {

    if (saving) return;

    setModal(null);
    setCurrent("");
    setPassword("");
    setConfirmation("");
    setVisible(false);
    setError("");
    setMessage("");
  }

  async function saveProfile(event: FormEvent) {

    event.preventDefault();
    if (saving) return;

    setSaving(true);
    setError("");
    setMessage("");

    try {

      const updated = await api("/auth/profile", {
        method: "PATCH",
        body: JSON.stringify({ name })
      });

      setUser(updated);
      setName(updated.name);
      setMessage("Perfil actualizado correctamente.");

    } catch (reason) {

      setError(
        reason instanceof Error
          ? reason.message
          : "No se pudo guardar el perfil"
      );

    } finally {
      setSaving(false);
    }
  }

  async function savePassword(event: FormEvent) {

    event.preventDefault();
    if (saving) return;

    setError("");

    if (password.length < 10) {
      setError(
        "La nueva contraseña debe tener al menos 10 caracteres."
      );
      return;
    }

    if (password !== confirmation) {
      setError("Las contraseñas no coinciden.");
      return;
    }

    setSaving(true);

    try {

      await api("/auth/password", {
        method: "PATCH",
        body: JSON.stringify({
          currentPassword: current,
          newPassword: password,
          confirmPassword: confirmation
        })
      });

      setCurrent("");
      setPassword("");
      setConfirmation("");

      window.alert(
        "Contraseña actualizada correctamente. " +
        "Ingresá nuevamente con tu nueva contraseña."
      );

      onLogout();

    } catch (reason) {

      setError(
        reason instanceof Error
          ? reason.message
          : "No se pudo cambiar la contraseña"
      );

    } finally {
      setSaving(false);
    }
  }

  const initial =
    user?.name?.trim().charAt(0).toUpperCase() || "?";

  return (

    <div className="relative">

      <button
        type="button"
        onClick={() => setMenu(value => !value)}
        aria-expanded={menu}
        aria-label="Menú de usuario"
        className="flex items-center gap-3 rounded-2xl border border-black/10 bg-white px-3 py-2 text-left shadow-sm"
      >

        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[#303216] text-lg font-bold text-white">
          {initial}
        </span>

        <span>
          <strong className="block text-sm text-[#303216]">
            {user?.name || "Mi cuenta"}
          </strong>
          <span className="block text-xs text-black/50">
            Administración
          </span>
        </span>

        <ChevronDown size={16}/>

      </button>

      {menu && (

        <>

          <button
            type="button"
            aria-label="Cerrar menú"
            onClick={() => setMenu(false)}
            className="fixed inset-0 z-40 cursor-default"
          />

          <div className="absolute right-0 z-50 mt-3 w-72 max-w-[85vw] overflow-hidden rounded-2xl border border-black/10 bg-white shadow-xl">

            <div className="border-b p-5">

              <strong className="block text-lg text-[#303216]">
                {user?.name || "Mi cuenta"}
              </strong>

              <p className="mt-1 break-all text-xs text-black/50">
                {user?.email}
              </p>

              <span className="mt-3 inline-block rounded-full bg-[#f2efe5] px-3 py-1 text-xs font-bold text-[#77772f]">
                {user?.role === "ADMIN"
                  ? "Administrador"
                  : "Usuario"}
              </span>

              {error && (
                <p className="mt-2 text-xs text-red-700">
                  {error}
                </p>
              )}

            </div>

            <button
              type="button"
              disabled={!user}
              onClick={() => openModal("profile")}
              className="flex w-full items-center gap-3 px-5 py-4 text-left text-sm font-bold hover:bg-[#f2efe5] disabled:opacity-50"
            >
              <UserRound size={18}/>
              Mi perfil
            </button>

            <button
              type="button"
              disabled={!user}
              onClick={() => openModal("password")}
              className="flex w-full items-center gap-3 px-5 py-4 text-left text-sm font-bold hover:bg-[#f2efe5] disabled:opacity-50"
            >
              <KeyRound size={18}/>
              Cambiar contraseña
            </button>

            <button
              type="button"
              onClick={onLogout}
              className="flex w-full items-center gap-3 border-t px-5 py-4 text-left text-sm font-bold text-red-700 hover:bg-red-50"
            >
              <LogOut size={18}/>
              Cerrar sesión
            </button>

          </div>

        </>

      )}

      {modal && (

        <div className="fixed inset-0 z-[100] grid place-items-center overflow-y-auto bg-black/50 p-4">

          <section
            role="dialog"
            aria-modal="true"
            aria-label={
              modal === "profile"
                ? "Mi perfil"
                : "Cambiar contraseña"
            }
            className="my-8 w-full max-w-lg rounded-[2rem] bg-[#fffbed] p-7 shadow-2xl"
          >

            <div className="flex items-center justify-between gap-3">

              <h2 className="text-3xl font-black">
                {modal === "profile"
                  ? "Mi perfil"
                  : "Cambiar contraseña"}
              </h2>

              <button
                type="button"
                disabled={saving}
                onClick={closeModal}
                aria-label="Cerrar"
                className="rounded-full p-2 hover:bg-black/5"
              >
                <X/>
              </button>

            </div>

            {error && (
              <p role="alert" className="mt-5 rounded-xl bg-red-50 p-3 text-sm font-bold text-red-700">
                {error}
              </p>
            )}

            {message && (
              <p role="status" className="mt-5 rounded-xl bg-green-50 p-3 text-sm font-bold text-green-800">
                {message}
              </p>
            )}

            {modal === "profile" ? (

              <form
                onSubmit={saveProfile}
                className="mt-6 space-y-5"
              >

                <label className="block text-sm font-bold">
                  Nombre
                  <input
                    required
                    minLength={2}
                    maxLength={100}
                    value={name}
                    onChange={event => setName(event.target.value)}
                    className="input mt-2 w-full"
                  />
                </label>

                <label className="block text-sm font-bold">
                  Correo electrónico
                  <input
                    value={user?.email || ""}
                    readOnly
                    className="input mt-2 w-full bg-black/5"
                  />
                </label>

                <label className="block text-sm font-bold">
                  Rol
                  <input
                    value="Administrador"
                    readOnly
                    className="input mt-2 w-full bg-black/5"
                  />
                </label>

                <button
                  disabled={saving}
                  className="button w-full bg-[#303216] text-white disabled:opacity-50"
                >
                  {saving ? "Guardando..." : "Guardar cambios"}
                </button>

              </form>

            ) : (

              <form
                onSubmit={savePassword}
                className="mt-6 space-y-5"
              >

                <label className="block text-sm font-bold">
                  Contraseña actual
                  <input
                    required
                    autoComplete="current-password"
                    type={visible ? "text" : "password"}
                    value={current}
                    onChange={event => setCurrent(event.target.value)}
                    className="input mt-2 w-full"
                  />
                </label>

                <label className="block text-sm font-bold">
                  Nueva contraseña
                  <input
                    required
                    minLength={10}
                    autoComplete="new-password"
                    type={visible ? "text" : "password"}
                    value={password}
                    onChange={event => setPassword(event.target.value)}
                    className="input mt-2 w-full"
                  />
                </label>

                <label className="block text-sm font-bold">
                  Confirmar nueva contraseña
                  <input
                    required
                    autoComplete="new-password"
                    type={visible ? "text" : "password"}
                    value={confirmation}
                    onChange={event => setConfirmation(event.target.value)}
                    className="input mt-2 w-full"
                  />
                </label>

                <button
                  type="button"
                  onClick={() => setVisible(value => !value)}
                  className="flex items-center gap-2 text-sm font-bold text-[#77772f]"
                >
                  {visible
                    ? <EyeOff size={18}/>
                    : <Eye size={18}/>}

                  {visible
                    ? "Ocultar contraseñas"
                    : "Mostrar contraseñas"}
                </button>

                <div className="rounded-xl bg-[#f2efe5] p-4 text-sm text-black/60">
                  Utilizá al menos 10 caracteres.
                  Al cambiar tu contraseña se cerrarán
                  las sesiones anteriores.
                </div>

                <button
                  disabled={saving}
                  className="button w-full bg-[#303216] text-white disabled:opacity-50"
                >
                  {saving
                    ? "Guardando..."
                    : "Cambiar contraseña"}
                </button>

              </form>

            )}

          </section>

        </div>

      )}

    </div>

  );
}

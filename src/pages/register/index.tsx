import Footer from "@/components/footer";
import Header from "@/components/navbar/header";
import { useState } from "react";
import { useRouter } from "next/router";
import { useAuth } from "@/context/AuthContext";
import type { UserRegister, SubmitStatus } from "@/lib/user/types";
import Link from "next/link";

// En dehors du composant : créé une seule fois, pas à chaque rendu.
const EMPTY_FORM: UserRegister = { name: "", email: "", password: "" };

export default function Register() {

  const router = useRouter();

  const { login } = useAuth();

  const [form, setForm] = useState(EMPTY_FORM); // type déduit : UserRegister
  const [status, setStatus] = useState<SubmitStatus>({state: "idle" }); // Type défaut : SubmitStatus

  const [isLoading, setIsLoading] = useState(false);

  // Un seul handler pour tous les champs : l'attribut `name` de l'input
  // dit quel champ du formulaire mettre à jour.
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

    const handleRegister = async (e: React.FormEvent) => {
      e.preventDefault();

      setStatus({state: "loading"})

    try {

      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });

      const data = await res.json();
      
      if (res.ok) {
        login(data.user, data.token);
        router.push("/");
      } else {
        setStatus( data.message || "Erreur lors de l'inscription");
      }
      } catch {
        setStatus({ state: "error", message: "Erreur de connexion, réessayez." });
      }
  };

  return (
    <div>
      <Header />
      <div className="flex items-center justify-center min-h-[80vh] px-4 bg-[#fafafa]">
        <div className="bg-white border border-gray-200 p-10 w-full max-w-md">
          <h2 className="text-2xl font-medium playfair-family text-center mb-8">
            Créer un compte
          </h2>

          <form onSubmit={handleRegister} className="flex flex-col gap-5">
            <div>
              <label className="block text-xs uppercase tracking-widest text-gray-500 mb-2">
                Prénom & Nom
              </label>
              <input
                type="text"
                name="name"
                value={form.name}
                onChange={handleChange}
                className="w-full border border-gray-300 px-4 py-3 text-sm outline-none focus:border-black transition-colors"
                placeholder="Marie Dupont"
              />
            </div>

            <div>
              <label className="block text-xs uppercase tracking-widest text-gray-500 mb-2">
                Email
              </label>
              <input
                type="email"
                required
                name="email"               
                value={form.email}
                onChange={handleChange}
                className="w-full border border-gray-300 px-4 py-3 text-sm outline-none focus:border-black transition-colors"
                placeholder="votre@email.com"
              />
            </div>

            <div>
              <label className="block text-xs uppercase tracking-widest text-gray-500 mb-2">
                Mot de passe
              </label>
              <input
                type="password"
                required
                name="password"
                value={form.password}
                onChange={handleChange}
                className="w-full border border-gray-300 px-4 py-3 text-sm outline-none focus:border-black transition-colors"
                placeholder="••••••••"
              />
            </div>
    
            {status.state === 'error' && <p>{status.message}</p>}

            <button
              type="submit"
              disabled={status.state  === "loading" }
              className="w-full bg-black text-white py-3 text-xs uppercase tracking-widest font-semibold hover:bg-gray-800 disabled:bg-gray-400 transition-colors"
            >
              {status.state === "loading" ? "Création..." : "Créer mon compte"}
            </button>
          </form>

          <p className="text-center text-sm text-gray-500 mt-6">
            Déjà un compte ?{" "}
            <Link href="/login" className="underline text-black">
              Se connecter
            </Link>
          </p>
        </div>
      </div>
      <Footer />
    </div>
  );
}

import Footer from "@/components/footer";
import Header from "@/components/navbar/header";
import { useRouter } from "next/router";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useAuth } from "@/context/AuthContext";
import { registerSchema, type RegisterInput } from "@/lib/user/schema";

const INPUT_CLASS =
  "w-full border border-gray-300 px-4 py-3 text-sm outline-none focus:border-black transition-colors";
const LABEL_CLASS = 
  "block text-xs uppercase tracking-widest text-gray-500 mb-2";
const ERROR_CLASS = 
  "text-sm text-red-600 mt-1";

export default function Register() {
  const router = useRouter();
  const { login } = useAuth();

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<RegisterInput>({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: "", email: "", password: "" },
  });

  const onSubmit = async (values: RegisterInput) => {
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const data = await res.json();

      if (!res.ok) {
        setError("root", { message: data.message ?? "Erreur lors de l'inscription" });
        return;
      }

      login(data.user, data.token);
      router.push("/");
    } catch {
      setError("root", { message: "Erreur de connexion, réessayez." });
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

          <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-5">
            <div>
              <label htmlFor="name" className={LABEL_CLASS}>
                Prénom & Nom
              </label>
              <input
                id="name"
                type="text"
                {...register("name")}
                className={INPUT_CLASS}
                placeholder="Marie Dupont"
              />
              {errors.name && <p className={ERROR_CLASS}>{errors.name.message}</p>}
            </div>

            <div>
              <label htmlFor="email" className={LABEL_CLASS}>
                Email
              </label>
              <input
                id="email"
                type="email"
                {...register("email")}
                className={INPUT_CLASS}
                placeholder="votre@email.com"
              />
              {errors.email && <p className={ERROR_CLASS}>{errors.email.message}</p>}
            </div>

            <div>
              <label htmlFor="password" className={LABEL_CLASS}>
                Mot de passe
              </label>
              <input
                id="password"
                type="password"
                {...register("password")}
                className={INPUT_CLASS}
                placeholder="••••••••"
              />
              {errors.password && <p className={ERROR_CLASS}>{errors.password.message}</p>}
            </div>

            {errors.root && <p className="text-sm text-red-600">{errors.root.message}</p>}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full bg-black text-white py-3 text-xs uppercase tracking-widest font-semibold hover:bg-gray-800 disabled:bg-gray-400 transition-colors"
            >
              {isSubmitting ? "Création..." : "Créer mon compte"}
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

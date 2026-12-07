export type UserRegister = {
  name: string;
  email: string;
  password: string;
};

export type SubmitStatus = | { state: "idle", message : "Nothing happening gang"}  
                           | { state: "loading", message: "Chargement en cours." }  
                           | { state:  "error", message: "Il y'a une erreur en cours"} 

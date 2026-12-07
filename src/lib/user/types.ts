export type UserRegister = {
  name: string;
  email: string;
  password: string;
};

export type SubmitStatus = | { state: "idle"}  
                           | { state: "loading"}  
                           | { state:  "error", message: string} 

import { createContext, useContext, useEffect, useMemo, useState } from "react";
const AuthContext = createContext(null);
export const rolePaths = {"Pet Owner":"/owner/dashboard",Veterinarian:"/veterinarian/dashboard","Shelter Staff":"/shelter/dashboard","Pet Shop Owner":"/shop/dashboard","Service Provider":"/provider/dashboard",Administrator:"/admin/dashboard"};
export const demoAccounts = [
{role:"Pet Owner",name:"أحمد محمد",email:"owner@petcarehub.demo",password:"PetCare123"},
{role:"Veterinarian",name:"د. مريم أحمد",email:"vet@petcarehub.demo",password:"PetCare123"},
{role:"Shelter Staff",name:"سارة محمود",email:"shelter@petcarehub.demo",password:"PetCare123"},
{role:"Pet Shop Owner",name:"عمر حسن",email:"shop@petcarehub.demo",password:"PetCare123"},
{role:"Service Provider",name:"نور علي",email:"provider@petcarehub.demo",password:"PetCare123"},
{role:"Administrator",name:"يوسف خالد",email:"admin@petcarehub.demo",password:"PetCare123"}];
const USER_KEY="petcarehub-demo-user", ACCOUNTS_KEY="petcarehub-demo-accounts";
function readStorage(key,fallback){try{return JSON.parse(localStorage.getItem(key)||"null")??fallback}catch{return fallback}}
export function AuthProvider({children}){
 const [user,setUser]=useState(()=>readStorage(USER_KEY,readStorage("PetCare Hub-demo-user",null)));
 const [registered,setRegistered]=useState(()=>readStorage(ACCOUNTS_KEY,readStorage("PetCare Hub-demo-accounts",[])));
 useEffect(()=>{localStorage.removeItem("PetCare Hub-demo-user");if(user)localStorage.setItem(USER_KEY,JSON.stringify(user));else localStorage.removeItem(USER_KEY)},[user]);
 useEffect(()=>{localStorage.removeItem("PetCare Hub-demo-accounts");localStorage.setItem(ACCOUNTS_KEY,JSON.stringify(registered))},[registered]);
 const value=useMemo(()=>({user,
 login:(email,password,role)=>{const clean=email.trim().toLowerCase();const account=[...demoAccounts,...registered].find(a=>a.email.toLowerCase()===clean&&a.password===password&&(!role||a.role===role));if(!account)return{ok:false,message:"بيانات الدخول أو نوع الحساب غير صحيح. اختار حساب تجريبي من القائمة وجرب تاني."};const session={name:account.name,email:account.email,role:account.role};setUser(session);return{ok:true,user:session}},
 register:(details)=>{const email=details.email.trim().toLowerCase();if([...demoAccounts,...registered].some(a=>a.email.toLowerCase()===email))return{ok:false,message:"الإيميل ده مسجل بالفعل. سجل دخول بدل ما تعمل حساب جديد."};const account={...details,email,name:details.name.trim()};setRegistered(p=>[...p,account]);const session={name:account.name,email:account.email,role:account.role};setUser(session);return{ok:true,user:session}},
 logout:()=>setUser(null)}),[user,registered]);
 return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
export function useAuth(){return useContext(AuthContext)}

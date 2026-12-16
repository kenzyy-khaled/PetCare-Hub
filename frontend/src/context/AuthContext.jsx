import {createContext,useContext,useEffect,useMemo,useState} from "react";
const AuthContext=createContext(null);
export const rolePaths={"Pet Owner":"/owner/dashboard","Veterinarian":"/veterinarian/dashboard","Shelter Staff":"/shelter/dashboard","Pet Shop Owner":"/shop/dashboard","Service Provider":"/provider/dashboard","Administrator":"/admin/dashboard"};
export const demoAccounts=[
{role:"Pet Owner",name:"Emma Wilson",email:"owner@pawpals.demo",password:"Pawpals123"},
{role:"Veterinarian",name:"Dr. Sarah Wilson",email:"vet@pawpals.demo",password:"Pawpals123"},
{role:"Shelter Staff",name:"Olivia Parker",email:"shelter@pawpals.demo",password:"Pawpals123"},
{role:"Pet Shop Owner",name:"Noah Carter",email:"shop@pawpals.demo",password:"Pawpals123"},
{role:"Service Provider",name:"Mia Services",email:"provider@pawpals.demo",password:"Pawpals123"},
{role:"Administrator",name:"Admin Demo",email:"admin@pawpals.demo",password:"Pawpals123"}
];
function readStorage(key,fallback){try{return JSON.parse(localStorage.getItem(key)||JSON.stringify(fallback))}catch{return fallback}}
export function AuthProvider({children}){const[user,setUser]=useState(()=>readStorage("pawpals-demo-user",null));const[registered,setRegistered]=useState(()=>readStorage("pawpals-demo-accounts",[]));useEffect(()=>{if(user)localStorage.setItem("pawpals-demo-user",JSON.stringify(user));else localStorage.removeItem("pawpals-demo-user")},[user]);useEffect(()=>{localStorage.setItem("pawpals-demo-accounts",JSON.stringify(registered))},[registered]);const value=useMemo(()=>({user,login:(email,password,role)=>{const account=[...demoAccounts,...registered].find(a=>a.email.toLowerCase()===email.trim().toLowerCase()&&a.password===password&&(!role||a.role===role));if(!account)return {ok:false,message:"Email, password or account type is incorrect. Try a demo account below."};const session={name:account.name,email:account.email,role:account.role};setUser(session);return {ok:true,user:session}},register:(details)=>{if([...demoAccounts,...registered].some(a=>a.email.toLowerCase()===details.email.trim().toLowerCase()))return {ok:false,message:"An account with this email already exists. Please log in instead."};const account={...details,email:details.email.trim()};setRegistered(prev=>[...prev,account]);const session={name:account.name,email:account.email,role:account.role};setUser(session);return {ok:true,user:session}},logout:()=>setUser(null)}),[user,registered]);return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>}
export function useAuth(){return useContext(AuthContext)}
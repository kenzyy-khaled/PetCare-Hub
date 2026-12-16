import {createContext,useContext,useEffect,useMemo,useState} from "react";
const AuthContext=createContext(null);
export const rolePaths={"Pet Owner":"/owner/dashboard","Veterinarian":"/veterinarian/dashboard","Shelter Staff":"/shelter/dashboard","Pet Shop Owner":"/shop/dashboard","Service Provider":"/provider/dashboard","Administrator":"/admin/dashboard"};
export const demoAccounts=[
{role:"Pet Owner",name:"Emma Wilson",email:"owner@pawpals.demo",password:"Pawpals123",description:"Manage pets, health records, appointments and purchases."},
{role:"Veterinarian",name:"Dr. Sarah Wilson",email:"vet@pawpals.demo",password:"Pawpals123",description:"View appointments, patients and medical records."},
{role:"Shelter Staff",name:"Olivia Parker",email:"shelter@pawpals.demo",password:"Pawpals123",description:"Manage adoptable animals and adoption applications."},
{role:"Pet Shop Owner",name:"Noah Carter",email:"shop@pawpals.demo",password:"Pawpals123",description:"Manage products, inventory and customer orders."},
{role:"Service Provider",name:"Mia Services",email:"provider@pawpals.demo",password:"Pawpals123",description:"Manage grooming, walking and training bookings."},
{role:"Administrator",name:"Admin Demo",email:"admin@pawpals.demo",password:"Pawpals123",description:"Manage the platform and review activity."}
];
export function AuthProvider({children}){const[user,setUser]=useState(()=>{try{return JSON.parse(localStorage.getItem("pawpals-demo-user")||"null")}catch{return null}});useEffect(()=>{if(user)localStorage.setItem("pawpals-demo-user",JSON.stringify(user));else localStorage.removeItem("pawpals-demo-user")},[user]);const value=useMemo(()=>({user,login:(email,password,role)=>{const account=demoAccounts.find(a=>a.email.toLowerCase()===email.trim().toLowerCase()&&a.password===password&&(!role||a.role===role));if(!account)return {ok:false,message:"Email, password or account type is incorrect. Try a demo account below."};const session={name:account.name,email:account.email,role:account.role};setUser(session);return {ok:true,user:session}},register:(details)=>{const session={name:details.name,email:details.email,role:details.role};setUser(session);return session},logout:()=>setUser(null)}),[user]);return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>}
export function useAuth(){return useContext(AuthContext)}
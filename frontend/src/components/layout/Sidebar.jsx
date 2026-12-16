import {useEffect,useState} from "react";import {Link,useLocation} from "react-router-dom";import {PawPrint,Home,Heart,Stethoscope,CalendarDays,ShoppingBag,LayoutDashboard,UserRound,LogIn,UserPlus,ShieldCheck,LogOut,Store,HandHeart,ChevronRight} from "lucide-react";import {useAuth} from "../../context/AuthContext.jsx";
const publicLinks=[["/","Home",Home],["/adoption","Adoption",Heart],["/services","Pet Services",HandHeart],["/marketplace","Marketplace",ShoppingBag],["/portals","Member Portals",UserRound]];
const roleLinks={"Pet Owner":[["/owner/dashboard","My Dashboard",LayoutDashboard],["/owner/healthcare","Pet Health Records",Heart],["/services","My Services",CalendarDays],["/marketplace","My Purchases",ShoppingBag]],"Veterinarian":[["/veterinarian/dashboard","Doctor Dashboard",Stethoscope]],"Shelter Staff":[["/shelter/dashboard","Shelter Dashboard",PawPrint]],"Pet Shop Owner":[["/shop/dashboard","Shop Dashboard",Store]],"Service Provider":[["/provider/dashboard","Provider Dashboard",CalendarDays]],"Administrator":[["/admin/dashboard","Admin Dashboard",ShieldCheck]]};
export function Sidebar(){
 const[open,setOpen]=useState(()=>window.innerWidth>760);const{pathname}=useLocation();const{user,logout}=useAuth();
 useEffect(()=>{document.body.classList.toggle("sidebar-collapsed",!open);return()=>document.body.classList.remove("sidebar-collapsed")},[open]);
 useEffect(()=>{if(window.innerWidth<=760)setOpen(false)},[pathname]);
 return <>
  <button className={"sidebar-toggle "+(open?"is-open":"")} aria-label={open?"إغلاق القائمة":"فتح القائمة"} title={open?"إغلاق القائمة":"فتح القائمة"} onClick={()=>setOpen(v=>!v)}><PawPrint size={23}/><span>{open?"×":"☰"}</span></button>
  {!(!open)&&window.innerWidth<=760&&<button className="sidebar-scrim" aria-label="إغلاق القائمة" onClick={()=>setOpen(false)}/>}
  <aside className={"app-sidebar "+(open?"sidebar-open":"sidebar-closed")}>
   <div className="sidebar-brand"><Link to="/" onClick={()=>setOpen(false)}><PawPrint/> PetCare Hub<span>.</span></Link><button className="sidebar-close" onClick={()=>setOpen(false)} aria-label="إغلاق القائمة"><PawPrint size={20}/></button></div>
   <div className="sidebar-scroll"><p className="sidebar-caption">EXPLORE</p>{publicLinks.map(([to,label,Icon])=><Link onClick={()=>setOpen(false)} className={"sidebar-link "+(pathname===to?"selected":"")} to={to} key={to}><Icon size={18}/><span>{label}</span><ChevronRight size={14}/></Link>)}
   {user&&<><p className="sidebar-caption">MY WORKSPACE</p>{(roleLinks[user.role]||[]).map(([to,label,Icon])=><Link onClick={()=>setOpen(false)} className={"sidebar-link "+(pathname===to?"selected":"")} to={to} key={to}><Icon size={18}/><span>{label}</span><ChevronRight size={14}/></Link>)}<div className="sidebar-user"><div className="user-avatar">{user.name?.charAt(0)||"P"}</div><div className="user-details"><b>{user.name}</b><small>{user.role}</small></div></div><button className="sidebar-link sidebar-logout" onClick={()=>{logout();setOpen(false)}}><LogOut size={18}/><span>Log out</span></button></>}
   </div><div className="sidebar-bottom">{user?<span className="sidebar-status">Signed in as {user.role}</span>:<><Link className="sidebar-auth" to="/auth/login" onClick={()=>setOpen(false)}><LogIn size={17}/> Log in</Link><Link className="sidebar-register" to="/portals" onClick={()=>setOpen(false)}><UserPlus size={17}/> Create account</Link></>}<small>Made with love for every paw 🐾</small></div>
  </aside>
 </>
}

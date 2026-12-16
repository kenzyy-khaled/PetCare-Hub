import {useState} from "react";
import {useNavigate} from "react-router-dom";
import {SiteShell} from "../components/layout/SiteShell.jsx";
import {useAuth} from "../context/AuthContext.jsx";
const services=[
{name:"تجميل وتنظيف",desc:"استحمام وتمشيط وقص أظافر وتنضيف كامل.",emoji:"✂️",price:"من ٣٥٠ جنيه",bg:"bg-purple"},
{name:"تمشية الكلاب",desc:"تمشيات آمنة يومية وحركة ونشاط.",emoji:"🐕",price:"من ٢٠٠ جنيه",bg:"bg-green"},
{name:"تدريب الحيوانات",desc:"تدريب إيجابي وصبور لسلوك أفضل.",emoji:"🎾",price:"من ٤٥٠ جنيه",bg:"bg-yellow"},
{name:"كشف بيطري",desc:"متابعة دورية واطمئنان على صحة صاحبك.",emoji:"🩺",price:"من ٥٠٠ جنيه",bg:"bg-blue"},
{name:"رعاية في البيت",desc:"رعاية موثوقة لحيوانك وإنت مسافر.",emoji:"🏡",price:"من ٣٠٠ جنيه",bg:"bg-coral"},
{name:"إقامة للحيوانات",desc:"مكان آمن ومريح لإقامة صاحبك.",emoji:"🛏️",price:"من ٤٠٠ جنيه",bg:"bg-green"},
{name:"العناية بالأسنان",desc:"تنضيف ومتابعة صحة الأسنان والفم.",emoji:"🦷",price:"من ٣٥٠ جنيه",bg:"bg-purple"},
{name:"رعاية الحيوانات الصغيرة",desc:"رعاية لطيفة للأرانب والعصافير والحيوانات الصغيرة.",emoji:"🐰",price:"من ٢٥٠ جنيه",bg:"bg-yellow"}];
export function ServicesPage(){const[selected,setSelected]=useState("");const[date,setDate]=useState("");const navigate=useNavigate();const{user}=useAuth();
 function book(){if(!user||user.role!=="Pet Owner"){navigate("/auth/login?role=Pet%20Owner",{state:{from:"/services"}});return}alert("تم حفظ طلب الحجز التجريبي على الواجهة فقط. مفيش Backend متوصل.");setSelected("");setDate("")}
 return <SiteShell><section className="page-hero"><div className="container"><span className="eyebrow">رعاية تريح بالك</span><h1>خدمات لكل حيوان أليف</h1><p>من التنضيف والكشف البيطري للتمشية والإقامة، اختار الرعاية اللي تناسب صاحبك.</p></div></section><section className="section container"><div className="section-head"><div><span className="eyebrow">الرعاية بقت أسهل</span><h2>اكتشف خدماتنا</h2><p className="section-sub">اختار الخدمة المناسبة وحدد اليوم اللي يناسبك.</p></div></div><div className="card-grid service-grid">{services.map(s=><article className={"color-card "+s.bg} key={s.name}><div className="service-emoji">{s.emoji}</div><h3>{s.name}</h3><p>{s.desc}</p><div className="service-bottom"><b>{s.price}</b><button className="btn btn-small" onClick={()=>setSelected(s.name)}>احجز دلوقتي</button></div></article>)}</div>{selected&&<div className="panel detail-panel"><button className="close-button" onClick={()=>setSelected("")}>×</button><h2>حجز {selected}</h2><p className="muted">اختار التاريخ المفضل. لازم تسجل دخول بحساب صاحب حيوان أليف لإتمام الحجز.</p><input className="field date-field" type="date" min={new Date().toISOString().slice(0,10)} value={date} onChange={e=>setDate(e.target.value)}/><button className="btn btn-dark" disabled={!date} onClick={book}>كمّل الحجز</button></div>}<div className="panel testimonial"><h2>رعاية من القلب</h2><p>«خدمة لطيفة وسهلة، وصاحبي رجع مبسوط!»</p><b>— مريم وبيلا</b></div></section></SiteShell>}

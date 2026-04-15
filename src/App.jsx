import { useState, useEffect, useCallback, useRef } from "react";
import { createClient } from "@supabase/supabase-js";
import logoImg from "./assets/logo.png";

const sb = createClient(
  "https://vpaselncxhpvgqqpmzgm.supabase.co",
  "sb_publishable_Po6AtbPkAQmg2qKTVlFQpQ_mwLDPiWk"
);

const DISCIPLINAS = ["Strong","Calistenia"];
const HORARIOS    = ["08:00","16:30","18:00","19:30"];
const PRECIOS     = { Strong:35, Calistenia:45 };
const PLANES = {
  mensual: { label:"Mensual (30 días)", dias:30, sesiones:null },
  tarjeta: { label:"Tarjeta (20 clases / 45 días)", dias:45, sesiones:20 },
};

const hoy      = () => new Date().toISOString().split("T")[0];
const addDays  = (d,n) => { const x=new Date(d); x.setDate(x.getDate()+n); return x.toISOString().split("T")[0]; };
const dLeft    = (v)   => Math.ceil((new Date(v)-new Date())/86400000);
const calcEdad = (fn)  => { if(!fn)return null; const h=new Date(),n=new Date(fn); let a=h.getFullYear()-n.getFullYear(); if(h<new Date(h.getFullYear(),n.getMonth(),n.getDate()))a--; return a; };
const esCumple = (fn)  => { if(!fn)return false; const h=new Date(),n=new Date(fn); return h.getMonth()===n.getMonth()&&h.getDate()===n.getDate(); };
const dcColor  = (d)   => d==="Strong"?"#e63946":"#ffffff";
const rColor   = (r)   => r==="admin"?"#e63946":r==="instructor"?"#aaaaaa":"#34d399";

const C = {
  bg:"#0a0a0a", surface:"#111111", surface2:"#1a1a1a",
  border:"#222222", red:"#e63946", white:"#ffffff",
  gray:"#888888", grayDark:"#444444", success:"#22c55e", warning:"#f59e0b",
};

// ── Componentes base ──────────────────────────────────────────────
function Pill({text,color="#888"}){return <span style={{background:`${color}18`,color,border:`1px solid ${color}33`,borderRadius:4,padding:"2px 8px",fontSize:10,fontWeight:700,whiteSpace:"nowrap",letterSpacing:1,textTransform:"uppercase"}}>{text}</span>;}
function Card({children,accent,style:s={}}){return <div style={{background:C.surface,border:`1px solid ${accent?accent+"55":C.border}`,borderRadius:8,padding:20,...s}}>{children}</div>;}
function Inp({label,...p}){return(<div>{label&&<label style={{color:C.gray,fontSize:11,display:"block",marginBottom:4,letterSpacing:1,textTransform:"uppercase"}}>{label}</label>}<input {...p} style={{width:"100%",background:C.surface2,border:`1px solid ${C.border}`,borderRadius:6,padding:"10px 12px",color:C.white,fontSize:13,outline:"none",boxSizing:"border-box",fontFamily:"inherit"}} onFocus={e=>e.target.style.borderColor=C.red} onBlur={e=>e.target.style.borderColor=C.border}/></div>);}
function Sel({label,children,...p}){return(<div>{label&&<label style={{color:C.gray,fontSize:11,display:"block",marginBottom:4,letterSpacing:1,textTransform:"uppercase"}}>{label}</label>}<select {...p} style={{width:"100%",background:C.surface2,border:`1px solid ${C.border}`,borderRadius:6,padding:"10px 12px",color:C.white,fontSize:13,outline:"none",boxSizing:"border-box",fontFamily:"inherit"}}>{children}</select></div>);}
function Btn({children,color=C.red,outline,small,full,...p}){return(<button {...p} style={{background:outline?"transparent":color,color:outline?color:C.white,border:`1px solid ${color}`,borderRadius:6,padding:small?"6px 14px":"10px 24px",fontWeight:700,cursor:p.disabled?"not-allowed":"pointer",fontSize:small?11:13,opacity:p.disabled?.4:1,whiteSpace:"nowrap",letterSpacing:1,textTransform:"uppercase",width:full?"100%":"auto",fontFamily:"inherit",...p.style}}>{children}</button>);}
function StatBox({icon,label,value,color=C.red,sub}){return(<div style={{background:C.surface,border:`1px solid ${C.border}`,borderRadius:8,padding:"18px 20px",borderLeft:`3px solid ${color}`}}><div style={{fontSize:20,marginBottom:6}}>{icon}</div><div style={{color:C.gray,fontSize:10,letterSpacing:1,textTransform:"uppercase",marginBottom:4}}>{label}</div><div style={{color,fontSize:26,fontWeight:900,lineHeight:1}}>{value}</div>{sub&&<div style={{color:C.grayDark,fontSize:11,marginTop:4}}>{sub}</div>}</div>);}
function Loader(){return <div style={{display:"flex",alignItems:"center",justifyContent:"center",padding:60,color:C.gray,letterSpacing:2,fontSize:12}}>CARGANDO...</div>;}
function ErrBox({msg}){return <div style={{background:"#e6394611",border:`1px solid ${C.red}44`,borderRadius:6,padding:"12px 16px",color:C.red,fontSize:13}}>⚠ {msg}</div>;}
function Logo(){return <img src={logoImg} alt="Rule Training" style={{height:34,width:"auto",filter:"invert(1)",objectFit:"contain"}}/>;}
function PageTitle({title,sub,action}){return(<div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:20,flexWrap:"wrap",gap:10}}><div><div style={{color:C.white,fontSize:20,fontWeight:900,letterSpacing:-0.5}}>{title}</div>{sub&&<div style={{color:C.gray,fontSize:12,marginTop:3}}>{sub}</div>}</div>{action}</div>);}

// ── LOGIN ─────────────────────────────────────────────────────────
function Login({onLogin}){
  const [email,setEmail]=useState("");const [pass,setPass]=useState("");const [err,setErr]=useState("");const [busy,setBusy]=useState(false);
  const go=async()=>{setBusy(true);setErr("");const{data,error}=await sb.auth.signInWithPassword({email,password:pass});if(error){setErr("Email o contraseña incorrectos");setBusy(false);return;}const{data:p}=await sb.from("perfiles").select("*").eq("id",data.user.id).single();onLogin({user:data.user,perfil:p});setBusy(false);};
  return(<div style={{minHeight:"100vh",background:C.bg,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",padding:20,fontFamily:"'Segoe UI',system-ui,sans-serif"}}><div style={{width:"100%",maxWidth:380,display:"flex",flexDirection:"column",gap:24}}><div style={{textAlign:"center"}}><Logo/><div style={{color:C.gray,fontSize:13,marginTop:10}}>Sistema de Gestión</div></div><Card><div style={{display:"flex",flexDirection:"column",gap:14}}><Inp label="Email" type="email" value={email} onChange={e=>{setEmail(e.target.value);setErr("");}} placeholder="tu@email.com"/><Inp label="Contraseña" type="password" value={pass} onChange={e=>{setPass(e.target.value);setErr("");}} placeholder="••••••••" onKeyDown={e=>e.key==="Enter"&&go()}/>{err&&<ErrBox msg={err}/>}<Btn onClick={go} disabled={busy} full>{busy?"INGRESANDO...":"INGRESAR"}</Btn></div></Card><div style={{textAlign:"center",color:C.grayDark,fontSize:12}}>RULE TRAINING — Ambato, Ecuador</div></div></div>);
}

// ── LAYOUT ────────────────────────────────────────────────────────
function Layout({perfil,view,setView,onLogout,children}){
  const [menuOpen,setMenuOpen]=useState(false);
  const isAlumno=perfil.rol==="alumno";
  const nav=isAlumno?[
    {id:"mi-perfil",icon:"👤",label:"Mi Membresía"},
    {id:"mi-rutina",icon:"💪",label:"Mi Rutina"},
    {id:"mi-nutricion",icon:"🥗",label:"Nutrición"},
    {id:"mis-asistencias",icon:"📅",label:"Asistencias"},
    {id:"mi-progreso",icon:"📈",label:"Mi Progreso"},
  ]:[
    {id:"dashboard",icon:"🏠",label:"Panel"},
    {id:"alumnos",icon:"👥",label:"Alumnos"},
    {id:"asistencia",icon:"📅",label:"Asistencia"},
    {id:"rutinas",icon:"💪",label:"Rutinas"},
    {id:"nutricion",icon:"🥗",label:"Nutrición"},
    ...(perfil.rol==="admin"?[{id:"pagos",icon:"💰",label:"Pagos"},{id:"usuarios",icon:"🔑",label:"Usuarios"}]:[]),
  ];
  const goTo=(id)=>{setView(id);setMenuOpen(false);};
  return(
    <div style={{minHeight:"100vh",background:C.bg,fontFamily:"'Segoe UI',system-ui,sans-serif"}}>
      <style>{`@media(min-width:768px){.mob-bar{display:none!important}.desk-side{display:flex!important}}@media(max-width:767px){.mob-bar{display:flex!important}.desk-side{display:none!important}}`}</style>
      <div className="mob-bar" style={{display:"none",position:"sticky",top:0,zIndex:100,background:C.surface,borderBottom:`1px solid ${C.border}`,padding:"10px 14px",alignItems:"center",justifyContent:"space-between"}}>
        <Logo/>
        <button onClick={()=>setMenuOpen(o=>!o)} style={{background:menuOpen?C.red:"transparent",border:`1px solid ${menuOpen?C.red:C.border}`,color:C.white,borderRadius:6,padding:"6px 12px",cursor:"pointer",fontSize:18,fontFamily:"inherit",lineHeight:1}}>☰</button>
      </div>
      {menuOpen&&(
        <div style={{position:"fixed",inset:0,zIndex:200,display:"flex"}}>
          <div style={{width:"75%",maxWidth:260,background:C.surface,display:"flex",flexDirection:"column",height:"100%",overflowY:"auto",boxShadow:"4px 0 24px #000a"}}>
            <div style={{padding:"12px 14px",borderBottom:`1px solid ${C.border}`,display:"flex",justifyContent:"space-between",alignItems:"center"}}><Logo/><button onClick={()=>setMenuOpen(false)} style={{background:"none",border:"none",color:C.gray,cursor:"pointer",fontSize:22,lineHeight:1}}>✕</button></div>
            <div style={{padding:"8px 10px",borderBottom:`1px solid ${C.border}`}}><div style={{display:"flex",alignItems:"center",gap:8}}><div style={{width:30,height:30,borderRadius:6,background:C.red,display:"flex",alignItems:"center",justifyContent:"center",fontWeight:900,color:C.white,fontSize:12}}>{perfil.nombre?.[0]}</div><div><div style={{color:C.white,fontSize:12,fontWeight:700}}>{perfil.nombre}</div><Pill text={perfil.rol} color={rColor(perfil.rol)}/></div></div></div>
            <nav style={{flex:1,padding:"8px",display:"flex",flexDirection:"column",gap:2}}>{nav.map(n=>{const a=view===n.id;return(<button key={n.id} onClick={()=>goTo(n.id)} style={{background:a?C.red:"transparent",border:"none",borderRadius:6,padding:"12px 14px",color:a?C.white:C.gray,display:"flex",alignItems:"center",gap:12,cursor:"pointer",fontSize:14,fontWeight:a?700:400,textAlign:"left",width:"100%",fontFamily:"inherit"}}><span style={{fontSize:16}}>{n.icon}</span>{n.label}</button>);})}</nav>
            <div style={{padding:"10px 8px",borderTop:`1px solid ${C.border}`}}><button onClick={()=>{onLogout();setMenuOpen(false);}} style={{width:"100%",background:"transparent",border:`1px solid ${C.border}`,borderRadius:6,padding:"10px",color:C.gray,cursor:"pointer",fontSize:13,fontFamily:"inherit"}}>← Cerrar sesión</button></div>
          </div>
          <div style={{flex:1,background:"#000000aa"}} onClick={()=>setMenuOpen(false)}/>
        </div>
      )}
      <div style={{display:"flex"}}>
        <div className="desk-side" style={{display:"none",width:200,background:C.surface,borderRight:`1px solid ${C.border}`,flexDirection:"column",flexShrink:0,position:"sticky",top:0,height:"100vh",overflowY:"auto"}}>
          <div style={{padding:"16px 14px",borderBottom:`1px solid ${C.border}`}}><Logo/><div style={{display:"flex",alignItems:"center",gap:8,marginTop:10}}><div style={{width:28,height:28,borderRadius:6,background:C.red,display:"flex",alignItems:"center",justifyContent:"center",fontWeight:900,color:C.white,fontSize:12,flexShrink:0}}>{perfil.nombre?.[0]}</div><div style={{overflow:"hidden",minWidth:0}}><div style={{color:C.white,fontSize:11,fontWeight:700,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{perfil.nombre}</div><Pill text={perfil.rol} color={rColor(perfil.rol)}/></div></div></div>
          <nav style={{flex:1,padding:"8px 6px",display:"flex",flexDirection:"column",gap:2}}>{nav.map(n=>{const a=view===n.id;return(<button key={n.id} onClick={()=>goTo(n.id)} style={{background:a?C.red:"transparent",border:"none",borderRadius:6,padding:"9px 10px",color:a?C.white:C.gray,display:"flex",alignItems:"center",gap:8,cursor:"pointer",fontSize:12,fontWeight:a?700:400,textAlign:"left",width:"100%",fontFamily:"inherit"}}><span style={{fontSize:13}}>{n.icon}</span>{n.label}</button>);})}</nav>
          <div style={{padding:"8px 6px",borderTop:`1px solid ${C.border}`}}><button onClick={onLogout} style={{width:"100%",background:"transparent",border:`1px solid ${C.border}`,borderRadius:6,padding:"8px",color:C.gray,cursor:"pointer",fontSize:11,fontFamily:"inherit"}}>← Salir</button></div>
        </div>
        <div style={{flex:1,padding:"14px",overflowY:"auto",maxWidth:"100%",boxSizing:"border-box",minWidth:0}}>{children}</div>
      </div>
    </div>
  );
}

// ── DASHBOARD (solo admin) ────────────────────────────────────────
function Dashboard({perfil}){
  const [s,setS]=useState({al:0,hoy:0,st:0,ca:0,ing:0});const [alertas,setAlertas]=useState([]);const [cumples,setCumples]=useState([]);const [busy,setBusy]=useState(true);
  useEffect(()=>{(async()=>{
    let q=sb.from("alumnos").select("id,nombre,apellido,disciplina,fecha_nacimiento,suscripciones(tipo,inicio,sesiones_restantes,activa)");
    const{data:al}=await q;if(!al)return;
    const activos=al.filter(a=>a.suscripciones?.[0]?.activa);
    const{data:as}=await sb.from("asistencias").select("id").eq("fecha",hoy());
    const alerts=[];
    activos.forEach(a=>{const sus=a.suscripciones?.[0];if(!sus)return;const vto=addDays(sus.inicio,PLANES[sus.tipo].dias);const dl=dLeft(vto);if(sus.tipo==="tarjeta"&&sus.sesiones_restantes<=3)alerts.push({txt:`${a.nombre} ${a.apellido}`,msg:`${sus.sesiones_restantes} clases`,c:C.warning});else if(dl<=7&&dl>0)alerts.push({txt:`${a.nombre} ${a.apellido}`,msg:`Vence en ${dl}d`,c:C.warning});else if(dl<=0)alerts.push({txt:`${a.nombre} ${a.apellido}`,msg:"Vencido",c:C.red});});
    const cb=al.filter(a=>esCumple(a.fecha_nacimiento));
    const ing=perfil.rol==="admin"?activos.reduce((s,a)=>s+PRECIOS[a.disciplina],0):0;
    setS({al:activos.length,hoy:as?.length||0,st:activos.filter(a=>a.disciplina==="Strong").length,ca:activos.filter(a=>a.disciplina==="Calistenia").length,ing});
    setAlertas(alerts);setCumples(cb);setBusy(false);
  })();},[perfil]);
  if(busy)return <Loader/>;
  return(
    <div>
      <PageTitle title="Panel Principal" sub={new Date().toLocaleDateString("es-EC",{weekday:"long",year:"numeric",month:"long",day:"numeric"})}/>
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(130px,1fr))",gap:12,marginBottom:18}}>
        <StatBox icon="👥" label="Activos" value={s.al} color={C.red}/>
        <StatBox icon="📅" label="Hoy" value={s.hoy} color={C.success}/>
        <StatBox icon="🏋️" label="Strong" value={s.st} color={C.red}/>
        <StatBox icon="🤸" label="Calistenia" value={s.ca} color={C.white}/>
        {perfil.rol==="admin"&&<StatBox icon="💰" label="Ingresos" value={`$${s.ing}`} color={C.success}/>}
      </div>
      {cumples.length>0&&(
        <Card accent="#f59e0b" style={{marginBottom:14}}>
          <div style={{color:"#f59e0b",fontWeight:700,marginBottom:10,fontSize:11,letterSpacing:1,textTransform:"uppercase"}}>🎂 Cumpleaños hoy</div>
          {cumples.map(a=>(
            <div key={a.id} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"8px 0",borderTop:`1px solid ${C.border}`,flexWrap:"wrap",gap:8}}>
              <span style={{color:C.white,fontSize:13}}>{a.nombre} {a.apellido}</span>
              <a href={`https://wa.me/?text=¡Feliz cumpleaños ${a.nombre}! 🎂 Todo el equipo de Rule Training te desea un excelente día 💪`} target="_blank" rel="noreferrer">
                <Btn small color="#25d366">WhatsApp 🎂</Btn>
              </a>
            </div>
          ))}
        </Card>
      )}
      {alertas.length>0&&(
        <Card accent={C.warning}>
          <div style={{color:C.warning,fontWeight:700,marginBottom:10,fontSize:11,letterSpacing:1,textTransform:"uppercase"}}>⚠ Requieren atención</div>
          {alertas.map((a,i)=>(
            <div key={i} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"8px 0",borderTop:`1px solid ${C.border}`,flexWrap:"wrap",gap:8}}>
              <span style={{color:C.white,fontSize:13}}>{a.txt}</span>
              <Pill text={a.msg} color={a.c}/>
            </div>
          ))}
        </Card>
      )}
    </div>
  );
}

// ── ALUMNOS ───────────────────────────────────────────────────────
function Alumnos({perfil}){
  const isAdmin=perfil.rol==="admin";
  const [al,setAl]=useState([]);const [busy,setBusy]=useState(true);
  const [search,setSearch]=useState("");const [fd,setFd]=useState("Todas");
  const [showF,setShowF]=useState(false);const [editId,setEditId]=useState(null);const [err,setErr]=useState("");
  const ef={nombre:"",apellido:"",email:"",password:"",fecha_nacimiento:"",telefono:"",horario:HORARIOS[0],disciplina:perfil.disciplina||DISCIPLINAS[0],peso:"",estatura:"",planTipo:"mensual",planInicio:hoy()};
  const [form,setForm]=useState(ef);
  const [editForm,setEditForm]=useState(null);

  const load=useCallback(async()=>{
    setBusy(true);
    let q=sb.from("alumnos").select("*,suscripciones(*)").order("apellido");
    if(perfil.rol==="instructor"&&perfil.disciplina!=="ambas")q=q.eq("disciplina",perfil.disciplina);
    const{data}=await q;setAl(data||[]);setBusy(false);
  },[perfil]);
  useEffect(()=>{load();},[load]);

  const filt=al.filter(a=>`${a.nombre} ${a.apellido}`.toLowerCase().includes(search.toLowerCase())&&(fd==="Todas"||a.disciplina===fd));

  const save=async()=>{
    if(!form.nombre||!form.apellido||!form.email){setErr("Nombre, apellido y correo son obligatorios");return;}
    setErr("");
    const{data:nd,error:ae}=await sb.auth.signUp({email:form.email,password:form.password||"Alumno123!",options:{data:{nombre:form.nombre,apellido:form.apellido,rol:"alumno"}}});
    if(ae&&!ae.message.includes("already")){setErr(ae.message);return;}
    const{data:a,error:e}=await sb.from("alumnos").insert({nombre:form.nombre,apellido:form.apellido,email:form.email,fecha_nacimiento:form.fecha_nacimiento||null,telefono:form.telefono||null,horario:form.horario,disciplina:form.disciplina,peso:form.peso?+form.peso:null,estatura:form.estatura?+form.estatura:null,user_id:nd?.user?.id||null,creado_por:perfil.id}).select().single();
    if(e){setErr(e.message);return;}
    await sb.from("suscripciones").insert({alumno_id:a.id,tipo:form.planTipo,inicio:form.planInicio,sesiones_restantes:form.planTipo==="tarjeta"?20:null,activa:true});
    setForm(ef);setShowF(false);load();
  };

  const saveEdit=async()=>{
    if(!editForm)return;
    await sb.from("alumnos").update({nombre:editForm.nombre,apellido:editForm.apellido,email:editForm.email,fecha_nacimiento:editForm.fecha_nacimiento||null,telefono:editForm.telefono||null,horario:editForm.horario,disciplina:editForm.disciplina,peso:editForm.peso?+editForm.peso:null,estatura:editForm.estatura?+editForm.estatura:null}).eq("id",editId);
    setEditId(null);setEditForm(null);load();
  };

  const renew=async(a)=>{const sus=a.suscripciones?.[0];if(!sus)return;await sb.from("suscripciones").update({inicio:hoy(),sesiones_restantes:sus.tipo==="tarjeta"?20:null,activa:true}).eq("id",sus.id);load();};
  const del=async(id)=>{if(!window.confirm("¿Eliminar alumno?"))return;await sb.from("alumnos").delete().eq("id",id);load();};

  const abrirEdicion=(a)=>{
    setEditId(a.id);
    setEditForm({nombre:a.nombre,apellido:a.apellido,email:a.email||"",fecha_nacimiento:a.fecha_nacimiento||"",telefono:a.telefono||"",horario:a.horario||HORARIOS[0],disciplina:a.disciplina,peso:a.peso||"",estatura:a.estatura||""});
  };

  if(busy)return <Loader/>;
  return(
    <div>
      <PageTitle title="Alumnos" sub={`${al.length} registrados`} action={<Btn onClick={()=>{setShowF(true);setForm(ef);setErr("");}}>+ Nuevo</Btn>}/>
      <div style={{display:"flex",gap:8,flexWrap:"wrap",marginBottom:14}}>
        <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Buscar..." style={{flex:1,minWidth:140,background:C.surface,border:`1px solid ${C.border}`,borderRadius:6,padding:"9px 12px",color:C.white,fontSize:13,outline:"none",fontFamily:"inherit"}}/>
        {["Todas",...DISCIPLINAS].map(d=><button key={d} onClick={()=>setFd(d)} style={{background:fd===d?C.red:C.surface,color:fd===d?C.white:C.gray,border:`1px solid ${fd===d?C.red:C.border}`,borderRadius:6,padding:"8px 12px",cursor:"pointer",fontSize:11,fontWeight:700,letterSpacing:1,textTransform:"uppercase",fontFamily:"inherit"}}>{d}</button>)}
      </div>

      {showF&&(
        <Card accent={C.red} style={{marginBottom:14}}>
          <div style={{color:C.red,fontWeight:700,marginBottom:12,fontSize:11,letterSpacing:1,textTransform:"uppercase"}}>Nuevo Alumno</div>
          {err&&<><ErrBox msg={err}/><div style={{height:10}}/></>}
          <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(150px,1fr))",gap:10}}>
            <Inp label="Nombre *" value={form.nombre} onChange={e=>setForm(p=>({...p,nombre:e.target.value}))}/>
            <Inp label="Apellido *" value={form.apellido} onChange={e=>setForm(p=>({...p,apellido:e.target.value}))}/>
            <Inp label="Email * (acceso app)" type="email" value={form.email} onChange={e=>setForm(p=>({...p,email:e.target.value}))}/>
            <Inp label="Contraseña inicial" value={form.password} onChange={e=>setForm(p=>({...p,password:e.target.value}))} placeholder="Alumno123!"/>
            <Inp label="Fecha nacimiento" type="date" value={form.fecha_nacimiento} onChange={e=>setForm(p=>({...p,fecha_nacimiento:e.target.value}))}/>
            <Inp label="Teléfono" value={form.telefono} onChange={e=>setForm(p=>({...p,telefono:e.target.value}))}/>
            <Sel label="Disciplina" value={form.disciplina} onChange={e=>setForm(p=>({...p,disciplina:e.target.value}))} disabled={!isAdmin&&perfil.disciplina!=="ambas"}>{(isAdmin||perfil.disciplina==="ambas"?DISCIPLINAS:[perfil.disciplina]).map(d=><option key={d}>{d}</option>)}</Sel>
            <Sel label="Horario" value={form.horario} onChange={e=>setForm(p=>({...p,horario:e.target.value}))}>{HORARIOS.map(h=><option key={h}>{h}</option>)}</Sel>
            <Sel label="Membresía" value={form.planTipo} onChange={e=>setForm(p=>({...p,planTipo:e.target.value}))}>{Object.entries(PLANES).map(([k,v])=><option key={k} value={k}>{v.label} — ${PRECIOS[form.disciplina]}</option>)}</Sel>
            <Inp label="Fecha inicio" type="date" value={form.planInicio} onChange={e=>setForm(p=>({...p,planInicio:e.target.value}))}/>
          </div>
          <div style={{marginTop:10,padding:"8px 12px",background:C.surface2,borderRadius:6,color:C.gray,fontSize:12}}>Los demás datos (peso, estatura) se pueden completar después</div>
          <div style={{display:"flex",gap:10,marginTop:12,flexWrap:"wrap"}}><Btn onClick={save}>Guardar</Btn><Btn outline onClick={()=>setShowF(false)}>Cancelar</Btn></div>
        </Card>
      )}

      {editId&&editForm&&(
        <Card accent={C.warning} style={{marginBottom:14}}>
          <div style={{color:C.warning,fontWeight:700,marginBottom:12,fontSize:11,letterSpacing:1,textTransform:"uppercase"}}>Editar Alumno</div>
          <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(150px,1fr))",gap:10}}>
            <Inp label="Nombre" value={editForm.nombre} onChange={e=>setEditForm(p=>({...p,nombre:e.target.value}))}/>
            <Inp label="Apellido" value={editForm.apellido} onChange={e=>setEditForm(p=>({...p,apellido:e.target.value}))}/>
            <Inp label="Email" type="email" value={editForm.email} onChange={e=>setEditForm(p=>({...p,email:e.target.value}))}/>
            <Inp label="Fecha nacimiento" type="date" value={editForm.fecha_nacimiento} onChange={e=>setEditForm(p=>({...p,fecha_nacimiento:e.target.value}))}/>
            <Inp label="Teléfono" value={editForm.telefono} onChange={e=>setEditForm(p=>({...p,telefono:e.target.value}))}/>
            <Sel label="Disciplina" value={editForm.disciplina} onChange={e=>setEditForm(p=>({...p,disciplina:e.target.value}))} disabled={!isAdmin&&perfil.disciplina!=="ambas"}>{(isAdmin||perfil.disciplina==="ambas"?DISCIPLINAS:[perfil.disciplina]).map(d=><option key={d}>{d}</option>)}</Sel>
            <Sel label="Horario" value={editForm.horario} onChange={e=>setEditForm(p=>({...p,horario:e.target.value}))}>{HORARIOS.map(h=><option key={h}>{h}</option>)}</Sel>
            <Inp label="Peso kg" type="number" value={editForm.peso} onChange={e=>setEditForm(p=>({...p,peso:e.target.value}))}/>
            <Inp label="Estatura cm" type="number" value={editForm.estatura} onChange={e=>setEditForm(p=>({...p,estatura:e.target.value}))}/>
          </div>
          <div style={{display:"flex",gap:10,marginTop:12,flexWrap:"wrap"}}>
            <Btn color={C.warning} onClick={saveEdit}>Guardar cambios</Btn>
            <Btn outline color={C.warning} onClick={()=>{setEditId(null);setEditForm(null);}}>Cancelar</Btn>
            {isAdmin&&<Btn color={C.success} small onClick={()=>renew(al.find(x=>x.id===editId))}>↺ Renovar membresía</Btn>}
            {isAdmin&&<Btn color={C.red} small outline onClick={()=>{del(editId);setEditId(null);}}>✕ Eliminar</Btn>}
          </div>
        </Card>
      )}

      <div style={{display:"flex",flexDirection:"column",gap:6}}>
        {filt.map(a=>{
          const sus=a.suscripciones?.[0];const plan=sus?PLANES[sus.tipo]:null;
          const vto=sus?addDays(sus.inicio,plan.dias):null;const dl=vto?dLeft(vto):null;
          const edad=calcEdad(a.fecha_nacimiento);const dc=dcColor(a.disciplina);
          const sinS=sus?.tipo==="tarjeta"&&sus.sesiones_restantes<=0;
          const vc=!dl||dl<=0?C.red:dl<=7?C.warning:C.success;
          const cumple=esCumple(a.fecha_nacimiento);
          return(
            <div key={a.id} style={{background:C.surface,border:`1px solid ${cumple?"#f59e0b":C.border}`,borderRadius:8,padding:"12px 14px",display:"flex",alignItems:"center",gap:10,flexWrap:"wrap"}}>
              <div style={{width:38,height:38,borderRadius:6,background:C.red,display:"flex",alignItems:"center",justifyContent:"center",fontWeight:900,color:C.white,fontSize:13,flexShrink:0}}>{a.nombre[0]}{a.apellido[0]}</div>
              <div style={{flex:1,minWidth:100}}>
                <div style={{color:C.white,fontWeight:700,fontSize:13}}>{a.apellido}, {a.nombre} {cumple?"🎂":""}</div>
                <div style={{color:C.gray,fontSize:11,marginTop:2}}>{edad?`${edad}a · `:""}📞 {a.telefono||"—"} · {a.horario}</div>
              </div>
              <div style={{display:"flex",gap:5,flexWrap:"wrap",alignItems:"center"}}>
                <Pill text={a.disciplina} color={dc}/>
                {plan&&<Pill text={plan.label.split(" ")[0]} color={C.gray}/>}
                {sus?.tipo==="tarjeta"?<Pill text={`${sus.sesiones_restantes} clases`} color={sinS?C.red:C.success}/>:dl!==null&&<Pill text={dl<=0?"Vencido":`${dl}d`} color={vc}/>}
                {vto&&<Pill text={`Vto: ${vto}`} color={C.grayDark}/>}
              </div>
              <Btn small outline onClick={()=>abrirEdicion(a)}>✏ Editar</Btn>
            </div>
          );
        })}
        {filt.length===0&&<div style={{color:C.gray,textAlign:"center",padding:40,fontSize:12,letterSpacing:1}}>SIN ALUMNOS REGISTRADOS</div>}
      </div>
    </div>
  );
}

// ── ASISTENCIA ────────────────────────────────────────────────────
function Asistencia({perfil}){
  const [fecha,setFecha]=useState(hoy());const [busca,setBusca]=useState("");
  const [al,setAl]=useState([]);const [da,setDa]=useState([]);const [busy,setBusy]=useState(true);
  const [histId,setHistId]=useState(null);const [hist,setHist]=useState([]);

  const load=useCallback(async()=>{
    setBusy(true);
    let q=sb.from("alumnos").select("*,suscripciones(*)").order("apellido");
    if(perfil.rol==="instructor"&&perfil.disciplina!=="ambas")q=q.eq("disciplina",perfil.disciplina);
    const{data:a}=await q;setAl(a||[]);
    const{data:d}=await sb.from("asistencias").select("*").eq("fecha",fecha);setDa(d||[]);
    setBusy(false);
  },[fecha,perfil]);
  useEffect(()=>{load();},[load]);

  const verHistorial=async(alumnoId)=>{
    const{data}=await sb.from("asistencias").select("*").eq("alumno_id",alumnoId).order("fecha",{ascending:false}).limit(30);
    setHist(data||[]);setHistId(alumnoId);
  };

  const filt=al.filter(a=>`${a.nombre} ${a.apellido}`.toLowerCase().includes(busca.toLowerCase())&&a.suscripciones?.[0]?.activa);

  const mark=async(a,doble=false)=>{
    const sus=a.suscripciones?.[0];
    const existe=da.find(x=>x.alumno_id===a.id);
    // Doble marcación: si ya existe y se pide doble, insertar segunda
    if(existe&&!doble)return;
    if(sus?.tipo==="tarjeta"){
      if(sus.sesiones_restantes<=0)return;
      await sb.from("suscripciones").update({sesiones_restantes:sus.sesiones_restantes-1}).eq("id",sus.id);
    }
    const hora=new Date().toTimeString().slice(0,5);
    await sb.from("asistencias").insert({alumno_id:a.id,fecha,hora,registrado_por:perfil.id});
    load();
  };
  const rem=async(id)=>{await sb.from("asistencias").delete().eq("id",id);load();};

  if(busy)return <Loader/>;
  const alumnoHist=al.find(x=>x.id===histId);
  return(
    <div>
      <PageTitle title="Asistencia" action={<div style={{display:"flex",gap:8,alignItems:"center",flexWrap:"wrap"}}><input type="date" value={fecha} onChange={e=>setFecha(e.target.value)} style={{background:C.surface,border:`1px solid ${C.border}`,borderRadius:6,padding:"7px 10px",color:C.white,fontSize:12,outline:"none",fontFamily:"inherit"}}/><div style={{background:`${C.success}18`,border:`1px solid ${C.success}44`,borderRadius:6,padding:"7px 12px",color:C.success,fontWeight:700,fontSize:12}}>{da.length} presentes</div></div>}/>

      {histId&&alumnoHist&&(
        <Card accent={C.white} style={{marginBottom:14}}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:12}}>
            <div style={{color:C.white,fontWeight:700,fontSize:13}}>Historial: {alumnoHist.nombre} {alumnoHist.apellido}</div>
            <button onClick={()=>setHistId(null)} style={{background:"none",border:"none",color:C.gray,cursor:"pointer",fontSize:20}}>✕</button>
          </div>
          {hist.length===0?<div style={{color:C.gray,fontSize:12}}>Sin registros</div>:hist.map(a=>(
            <div key={a.id} style={{display:"flex",justifyContent:"space-between",padding:"6px 0",borderBottom:`1px solid ${C.border}`}}>
              <span style={{color:C.white,fontSize:12}}>📅 {a.fecha}</span>
              <span style={{color:C.success,fontSize:12}}>🕐 {a.hora}</span>
            </div>
          ))}
        </Card>
      )}

      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(280px,1fr))",gap:14}}>
        <Card>
          <div style={{color:C.white,fontWeight:700,marginBottom:10,fontSize:11,letterSpacing:1,textTransform:"uppercase"}}>Pasar Lista</div>
          <input value={busca} onChange={e=>setBusca(e.target.value)} placeholder="Buscar..." style={{width:"100%",background:C.surface2,border:`1px solid ${C.border}`,borderRadius:6,padding:"8px 10px",color:C.white,fontSize:13,outline:"none",marginBottom:8,boxSizing:"border-box",fontFamily:"inherit"}}/>
          <div style={{display:"flex",flexDirection:"column",gap:4,maxHeight:420,overflowY:"auto"}}>
            {filt.map(a=>{
              const marcaciones=da.filter(x=>x.alumno_id===a.id);const count=marcaciones.length;
              const sus=a.suscripciones?.[0];const sinS=sus?.tipo==="tarjeta"&&sus.sesiones_restantes<=0;
              return(
                <div key={a.id} style={{padding:"8px 10px",background:count>0?`${C.success}11`:C.surface2,border:`1px solid ${count>0?C.success:C.border}`,borderRadius:6}}>
                  <div style={{display:"flex",alignItems:"center",gap:8}}>
                    <div style={{flex:1,minWidth:0}}>
                      <div style={{color:C.white,fontSize:12,fontWeight:600,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{a.apellido}, {a.nombre}</div>
                      <div style={{color:C.gray,fontSize:10}}>{a.horario} · {a.disciplina}{sus?.tipo==="tarjeta"?` · ${sus.sesiones_restantes} clases`:""}</div>
                    </div>
                    <button onClick={()=>verHistorial(a.id)} style={{background:"none",border:`1px solid ${C.border}`,color:C.gray,borderRadius:4,padding:"3px 7px",cursor:"pointer",fontSize:10,fontFamily:"inherit"}}>📋</button>
                    <button onClick={()=>mark(a,false)} disabled={count>0||sinS} style={{background:count>0?C.success:sinS?C.grayDark:C.red,color:C.white,border:"none",borderRadius:6,padding:"5px 10px",cursor:count>0||sinS?"default":"pointer",fontSize:11,fontWeight:700,letterSpacing:1,textTransform:"uppercase",flexShrink:0,fontFamily:"inherit"}}>
                      {count>0?`✓${count>1?` x${count}`:""}`:sinS?"Sin clases":"Marcar"}
                    </button>
                  </div>
                  {count>0&&sus?.tipo==="tarjeta"&&(
                    <button onClick={()=>mark(a,true)} style={{marginTop:6,width:"100%",background:`${C.warning}22`,border:`1px solid ${C.warning}44`,color:C.warning,borderRadius:4,padding:"4px",cursor:"pointer",fontSize:10,fontFamily:"inherit",letterSpacing:1,textTransform:"uppercase"}}>+ Doble marcación</button>
                  )}
                </div>
              );
            })}
          </div>
        </Card>
        <Card accent={C.success}>
          <div style={{color:C.white,fontWeight:700,marginBottom:10,fontSize:11,letterSpacing:1,textTransform:"uppercase"}}>Presentes — {fecha}</div>
          {da.length===0?<div style={{color:C.gray,fontSize:12}}>Sin registros</div>:da.map(a=>{
            const x=al.find(y=>y.id===a.alumno_id);
            return x?(<div key={a.id} style={{display:"flex",alignItems:"center",gap:8,padding:"8px 0",borderBottom:`1px solid ${C.border}`}}><div style={{flex:1,minWidth:0}}><div style={{color:C.white,fontSize:12,fontWeight:600}}>{x.apellido}, {x.nombre}</div><div style={{color:C.success,fontSize:10}}>{a.hora} · {x.disciplina}</div></div><button onClick={()=>rem(a.id)} style={{background:"none",border:`1px solid ${C.red}44`,color:C.red,borderRadius:4,padding:"3px 7px",cursor:"pointer",fontSize:10,fontFamily:"inherit"}}>✕</button></div>):null;
          })}
        </Card>
      </div>
    </div>
  );
}

// ── RUTINAS ───────────────────────────────────────────────────────
function Rutinas({perfil}){
  const isAdmin=perfil.rol==="admin";
  const [rut,setRut]=useState([]);const [al,setAl]=useState([]);const [busy,setBusy]=useState(true);
  const [showF,setShowF]=useState(false);const [open,setOpen]=useState(null);
  const ef={nombre:"",disciplina:perfil.disciplina||DISCIPLINAS[0],nivel:"Básico",descripcion:"",ejercicios:""};const [form,setForm]=useState(ef);
  const NIVELES=["Básico","Intermedio","Avanzado"];
  const load=useCallback(async()=>{
    setBusy(true);
    let qr=sb.from("rutinas").select("*,rutinas_alumnos(alumno_id)").order("nombre");
    if(perfil.rol==="instructor"&&perfil.disciplina!=="ambas")qr=qr.eq("disciplina",perfil.disciplina);
    const{data:r}=await qr;
    let qa=sb.from("alumnos").select("id,nombre,apellido,disciplina,mostrar_rutina");
    if(perfil.rol==="instructor"&&perfil.disciplina!=="ambas")qa=qa.eq("disciplina",perfil.disciplina);
    const{data:a}=await qa;
    setRut(r||[]);setAl(a||[]);setBusy(false);
  },[perfil]);
  useEffect(()=>{load();},[load]);
  const save=async()=>{if(!form.nombre)return;await sb.from("rutinas").insert({nombre:form.nombre,disciplina:form.disciplina,descripcion:form.descripcion,ejercicios:form.ejercicios.split("\n").filter(Boolean),creado_por:perfil.id});setForm(ef);setShowF(false);load();};
  const tog=async(rId,aId,has)=>{if(has)await sb.from("rutinas_alumnos").delete().eq("rutina_id",rId).eq("alumno_id",aId);else await sb.from("rutinas_alumnos").insert({rutina_id:rId,alumno_id:aId});load();};
  const del=async(id)=>{if(isAdmin){await sb.from("rutinas").delete().eq("id",id);load();}};
  const toggleMostrar=async(aId,val)=>{await sb.from("alumnos").update({mostrar_rutina:val}).eq("id",aId);load();};
  if(busy)return <Loader/>;
  return(
    <div>
      <PageTitle title="Rutinas" sub={`${rut.length} rutinas`} action={<Btn onClick={()=>{setShowF(true);setForm(ef);}}>+ Nueva</Btn>}/>
      {showF&&(
        <Card accent={C.red} style={{marginBottom:14}}>
          <div style={{color:C.red,fontWeight:700,marginBottom:12,fontSize:11,letterSpacing:1,textTransform:"uppercase"}}>Nueva Rutina</div>
          <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(150px,1fr))",gap:10}}>
            <Inp label="Nombre" value={form.nombre} onChange={e=>setForm(p=>({...p,nombre:e.target.value}))}/>
            <Sel label="Disciplina" value={form.disciplina} onChange={e=>setForm(p=>({...p,disciplina:e.target.value}))} disabled={!isAdmin&&perfil.disciplina!=="ambas"}>{(isAdmin||perfil.disciplina==="ambas"?DISCIPLINAS:[perfil.disciplina]).map(d=><option key={d}>{d}</option>)}</Sel>
            <Sel label="Nivel" value={form.nivel} onChange={e=>setForm(p=>({...p,nivel:e.target.value}))}>{NIVELES.map(n=><option key={n}>{n}</option>)}</Sel>
          </div>
          <div style={{marginTop:10}}><label style={{color:C.gray,fontSize:11,display:"block",marginBottom:4,letterSpacing:1,textTransform:"uppercase"}}>Descripción</label><textarea value={form.descripcion} onChange={e=>setForm(p=>({...p,descripcion:e.target.value}))} rows={2} style={{width:"100%",background:C.surface2,border:`1px solid ${C.border}`,borderRadius:6,padding:"8px 10px",color:C.white,fontSize:12,outline:"none",resize:"vertical",boxSizing:"border-box",fontFamily:"inherit"}}/></div>
          <div style={{marginTop:10}}><label style={{color:C.gray,fontSize:11,display:"block",marginBottom:4,letterSpacing:1,textTransform:"uppercase"}}>Ejercicios (uno por línea)</label><textarea value={form.ejercicios} onChange={e=>setForm(p=>({...p,ejercicios:e.target.value}))} rows={6} placeholder={"Sentadilla 4x8\nPress banca 3x10"} style={{width:"100%",background:C.surface2,border:`1px solid ${C.border}`,borderRadius:6,padding:"8px 10px",color:C.white,fontSize:12,outline:"none",resize:"vertical",boxSizing:"border-box",fontFamily:"inherit"}}/></div>
          <div style={{display:"flex",gap:10,marginTop:12,flexWrap:"wrap"}}><Btn onClick={save}>Guardar</Btn><Btn outline onClick={()=>setShowF(false)}>Cancelar</Btn></div>
        </Card>
      )}
      <div style={{display:"flex",flexDirection:"column",gap:8}}>
        {rut.map(r=>{
          const dc=dcColor(r.disciplina);const isO=open===r.id;
          const asig=r.rutinas_alumnos?.map(x=>x.alumno_id)||[];
          const alD=al.filter(a=>a.disciplina===r.disciplina);
          return(
            <div key={r.id} style={{background:C.surface,border:`1px solid ${isO?C.red:C.border}`,borderRadius:8,padding:14}}>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",gap:8,flexWrap:"wrap"}}>
                <div style={{flex:1,minWidth:0}}>
                  <div style={{color:C.white,fontWeight:700,fontSize:14}}>{r.nombre}</div>
                  <div style={{display:"flex",gap:5,marginTop:5,flexWrap:"wrap"}}><Pill text={r.disciplina} color={dc}/><Pill text={`${r.ejercicios?.length||0} ejercicios`} color={C.gray}/><Pill text={`${asig.length} asignados`} color={C.success}/></div>
                </div>
                <div style={{display:"flex",gap:5,flexShrink:0}}>
                  <button onClick={()=>setOpen(isO?null:r.id)} style={{background:C.surface2,border:`1px solid ${C.border}`,color:C.gray,borderRadius:6,padding:"5px 10px",cursor:"pointer",fontSize:12,fontFamily:"inherit"}}>{isO?"▲":"▼"}</button>
                  {isAdmin&&<button onClick={()=>del(r.id)} style={{background:`${C.red}11`,border:`1px solid ${C.red}33`,color:C.red,borderRadius:6,padding:"5px 10px",cursor:"pointer",fontSize:12,fontFamily:"inherit"}}>✕</button>}
                </div>
              </div>
              {r.descripcion&&<p style={{color:C.gray,fontSize:12,margin:"8px 0 0",lineHeight:1.5}}>{r.descripcion}</p>}
              {isO&&(
                <div style={{marginTop:12,borderTop:`1px solid ${C.border}`,paddingTop:12}}>
                  <div style={{color:C.gray,fontSize:10,letterSpacing:1,textTransform:"uppercase",marginBottom:8}}>Ejercicios</div>
                  {r.ejercicios?.map((e,i)=><div key={i} style={{color:C.white,fontSize:12,padding:"6px 10px",background:C.surface2,borderRadius:4,marginBottom:4,borderLeft:`2px solid ${C.red}`}}>{i+1}. {e}</div>)}
                  <div style={{color:C.gray,fontSize:10,letterSpacing:1,textTransform:"uppercase",margin:"12px 0 8px"}}>Asignar y activar por alumno</div>
                  {alD.length===0?<div style={{color:C.grayDark,fontSize:12}}>Sin alumnos en {r.disciplina}</div>:alD.map(a=>(
                    <div key={a.id} style={{display:"flex",alignItems:"center",gap:10,padding:"6px 0",borderBottom:`1px solid ${C.border}`}}>
                      <input type="checkbox" checked={asig.includes(a.id)} onChange={()=>tog(r.id,a.id,asig.includes(a.id))} style={{accentColor:C.red}}/>
                      <span style={{color:C.white,fontSize:13,flex:1}}>{a.apellido}, {a.nombre}</span>
                      <div style={{display:"flex",alignItems:"center",gap:6}}>
                        <span style={{color:C.gray,fontSize:10}}>Visible:</span>
                        <button onClick={()=>toggleMostrar(a.id,!a.mostrar_rutina)} style={{background:a.mostrar_rutina?C.success:C.grayDark,border:"none",borderRadius:10,padding:"2px 8px",cursor:"pointer",color:C.white,fontSize:10,fontFamily:"inherit"}}>{a.mostrar_rutina?"Sí":"No"}</button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
        {rut.length===0&&<div style={{color:C.gray,padding:40,fontSize:12,letterSpacing:1,textTransform:"uppercase",textAlign:"center"}}>Sin rutinas creadas</div>}
      </div>
    </div>
  );
}

// ── NUTRICION ─────────────────────────────────────────────────────
function Nutricion({perfil}){
  const isAdmin=perfil.rol==="admin";
  const [pl,setPl]=useState([]);const [al,setAl]=useState([]);const [busy,setBusy]=useState(true);
  const [showF,setShowF]=useState(false);const [open,setOpen]=useState(null);
  const ef={nombre:"",disciplina:perfil.disciplina||DISCIPLINAS[0],calorias:"",comidas:"",tips:""};const [form,setForm]=useState(ef);
  const load=useCallback(async()=>{
    setBusy(true);
    let qn=sb.from("nutricion").select("*,nutricion_alumnos(alumno_id)").order("nombre");
    if(perfil.rol==="instructor"&&perfil.disciplina!=="ambas")qn=qn.eq("disciplina",perfil.disciplina);
    const{data:n}=await qn;
    let qa=sb.from("alumnos").select("id,nombre,apellido,disciplina,mostrar_nutricion");
    if(perfil.rol==="instructor"&&perfil.disciplina!=="ambas")qa=qa.eq("disciplina",perfil.disciplina);
    const{data:a}=await qa;
    setPl(n||[]);setAl(a||[]);setBusy(false);
  },[perfil]);
  useEffect(()=>{load();},[load]);
  const save=async()=>{if(!form.nombre)return;await sb.from("nutricion").insert({nombre:form.nombre,disciplina:form.disciplina,calorias:+form.calorias||null,comidas:form.comidas.split("\n").filter(Boolean),tips:form.tips,creado_por:perfil.id});setForm(ef);setShowF(false);load();};
  const tog=async(nId,aId,has)=>{if(has)await sb.from("nutricion_alumnos").delete().eq("nutricion_id",nId).eq("alumno_id",aId);else await sb.from("nutricion_alumnos").insert({nutricion_id:nId,alumno_id:aId});load();};
  const del=async(id)=>{if(isAdmin){await sb.from("nutricion").delete().eq("id",id);load();}};
  const toggleMostrar=async(aId,val)=>{await sb.from("alumnos").update({mostrar_nutricion:val}).eq("id",aId);load();};
  if(busy)return <Loader/>;
  return(
    <div>
      <PageTitle title="Nutrición" sub={`${pl.length} planes`} action={<Btn color={C.success} onClick={()=>{setShowF(true);setForm(ef);}}>+ Nueva</Btn>}/>
      {showF&&(
        <Card accent={C.success} style={{marginBottom:14}}>
          <div style={{color:C.success,fontWeight:700,marginBottom:12,fontSize:11,letterSpacing:1,textTransform:"uppercase"}}>Nueva Guía</div>
          <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(150px,1fr))",gap:10}}>
            <Inp label="Nombre" value={form.nombre} onChange={e=>setForm(p=>({...p,nombre:e.target.value}))}/>
            <Sel label="Disciplina" value={form.disciplina} onChange={e=>setForm(p=>({...p,disciplina:e.target.value}))} disabled={!isAdmin&&perfil.disciplina!=="ambas"}>{(isAdmin||perfil.disciplina==="ambas"?DISCIPLINAS:[perfil.disciplina]).map(d=><option key={d}>{d}</option>)}</Sel>
            <Inp label="Calorías/día" type="number" value={form.calorias} onChange={e=>setForm(p=>({...p,calorias:e.target.value}))}/>
          </div>
          <div style={{marginTop:10}}><label style={{color:C.gray,fontSize:11,display:"block",marginBottom:4,letterSpacing:1,textTransform:"uppercase"}}>Comidas (una por línea)</label><textarea value={form.comidas} onChange={e=>setForm(p=>({...p,comidas:e.target.value}))} rows={5} style={{width:"100%",background:C.surface2,border:`1px solid ${C.border}`,borderRadius:6,padding:"8px 10px",color:C.white,fontSize:12,outline:"none",resize:"vertical",boxSizing:"border-box",fontFamily:"inherit"}}/></div>
          <div style={{marginTop:10}}><label style={{color:C.gray,fontSize:11,display:"block",marginBottom:4,letterSpacing:1,textTransform:"uppercase"}}>Consejos</label><textarea value={form.tips} onChange={e=>setForm(p=>({...p,tips:e.target.value}))} rows={2} style={{width:"100%",background:C.surface2,border:`1px solid ${C.border}`,borderRadius:6,padding:"8px 10px",color:C.white,fontSize:12,outline:"none",resize:"vertical",boxSizing:"border-box",fontFamily:"inherit"}}/></div>
          <div style={{display:"flex",gap:10,marginTop:12,flexWrap:"wrap"}}><Btn color={C.success} onClick={save}>Guardar</Btn><Btn outline color={C.success} onClick={()=>setShowF(false)}>Cancelar</Btn></div>
        </Card>
      )}
      <div style={{display:"flex",flexDirection:"column",gap:8}}>
        {pl.map(n=>{
          const dc=dcColor(n.disciplina);const isO=open===n.id;const asig=n.nutricion_alumnos?.map(x=>x.alumno_id)||[];const alD=al.filter(a=>a.disciplina===n.disciplina);
          return(
            <div key={n.id} style={{background:C.surface,border:`1px solid ${isO?C.success:C.border}`,borderRadius:8,padding:14}}>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",gap:8,flexWrap:"wrap"}}>
                <div style={{flex:1,minWidth:0}}><div style={{color:C.white,fontWeight:700,fontSize:14}}>🥗 {n.nombre}</div><div style={{display:"flex",gap:5,marginTop:5,flexWrap:"wrap"}}><Pill text={n.disciplina} color={dc}/>{n.calorias&&<Pill text={`${n.calorias} kcal`} color={C.warning}/>}<Pill text={`${asig.length} asignados`} color={C.success}/></div></div>
                <div style={{display:"flex",gap:5,flexShrink:0}}><button onClick={()=>setOpen(isO?null:n.id)} style={{background:C.surface2,border:`1px solid ${C.border}`,color:C.gray,borderRadius:6,padding:"5px 10px",cursor:"pointer",fontSize:12,fontFamily:"inherit"}}>{isO?"▲":"▼"}</button>{isAdmin&&<button onClick={()=>del(n.id)} style={{background:`${C.red}11`,border:`1px solid ${C.red}33`,color:C.red,borderRadius:6,padding:"5px 10px",cursor:"pointer",fontSize:12,fontFamily:"inherit"}}>✕</button>}</div>
              </div>
              {isO&&(
                <div style={{marginTop:12,borderTop:`1px solid ${C.border}`,paddingTop:12}}>
                  {n.comidas?.map((c,i)=><div key={i} style={{color:C.white,fontSize:12,padding:"6px 10px",background:C.surface2,borderRadius:4,marginBottom:4,borderLeft:`2px solid ${C.success}`}}>{c}</div>)}
                  {n.tips&&<div style={{padding:"8px 12px",background:`${C.success}11`,borderRadius:6,color:C.success,fontSize:12,marginTop:8}}>💡 {n.tips}</div>}
                  <div style={{color:C.gray,fontSize:10,letterSpacing:1,textTransform:"uppercase",margin:"12px 0 8px"}}>Asignar y activar por alumno</div>
                  {alD.length===0?<div style={{color:C.grayDark,fontSize:12}}>Sin alumnos</div>:alD.map(a=>(
                    <div key={a.id} style={{display:"flex",alignItems:"center",gap:10,padding:"6px 0",borderBottom:`1px solid ${C.border}`}}>
                      <input type="checkbox" checked={asig.includes(a.id)} onChange={()=>tog(n.id,a.id,asig.includes(a.id))} style={{accentColor:C.success}}/>
                      <span style={{color:C.white,fontSize:13,flex:1}}>{a.apellido}, {a.nombre}</span>
                      <div style={{display:"flex",alignItems:"center",gap:6}}>
                        <span style={{color:C.gray,fontSize:10}}>Visible:</span>
                        <button onClick={()=>toggleMostrar(a.id,!a.mostrar_nutricion)} style={{background:a.mostrar_nutricion?C.success:C.grayDark,border:"none",borderRadius:10,padding:"2px 8px",cursor:"pointer",color:C.white,fontSize:10,fontFamily:"inherit"}}>{a.mostrar_nutricion?"Sí":"No"}</button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
        {pl.length===0&&<div style={{color:C.gray,padding:40,fontSize:12,letterSpacing:1,textTransform:"uppercase",textAlign:"center"}}>Sin guías creadas</div>}
      </div>
    </div>
  );
}

// ── PAGOS (solo admin) ────────────────────────────────────────────
function Pagos(){
  const [al,setAl]=useState([]);const [busy,setBusy]=useState(true);
  const load=async()=>{setBusy(true);const{data}=await sb.from("alumnos").select("*,suscripciones(*)").order("apellido");setAl(data||[]);setBusy(false);};
  useEffect(()=>{load();},[]);
  const renew=async(a)=>{const sus=a.suscripciones?.[0];if(!sus)return;await sb.from("suscripciones").update({inicio:hoy(),sesiones_restantes:sus.tipo==="tarjeta"?20:null,activa:true}).eq("id",sus.id);load();};
  const act=al.filter(a=>a.suscripciones?.[0]?.activa);
  const tot=act.reduce((s,a)=>s+PRECIOS[a.disciplina],0);
  if(busy)return <Loader/>;
  return(
    <div>
      <PageTitle title="Pagos y Membresías"/>
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(130px,1fr))",gap:12,marginBottom:18}}>
        <StatBox icon="💰" label="Ingresos est." value={`$${tot}`} color={C.success}/>
        <StatBox icon="👥" label="Activos" value={act.length} color={C.red}/>
        <StatBox icon="🏋️" label="Strong $35" value={act.filter(a=>a.disciplina==="Strong").length} color={C.red} sub={`$${act.filter(a=>a.disciplina==="Strong").length*35}`}/>
        <StatBox icon="🤸" label="Calistenia $45" value={act.filter(a=>a.disciplina==="Calistenia").length} color={C.white} sub={`$${act.filter(a=>a.disciplina==="Calistenia").length*45}`}/>
      </div>
      <Card>
        <div style={{color:C.white,fontWeight:700,marginBottom:12,fontSize:11,letterSpacing:1,textTransform:"uppercase"}}>Detalle por Alumno</div>
        {al.map(a=>{
          const sus=a.suscripciones?.[0];const plan=sus?PLANES[sus.tipo]:null;
          const vto=sus?addDays(sus.inicio,plan.dias):null;const dl=vto?dLeft(vto):null;
          const sinS=sus?.tipo==="tarjeta"&&sus.sesiones_restantes<=0;const venc=dl!==null&&(dl<=0||sinS);const dc=dcColor(a.disciplina);
          return(
            <div key={a.id} style={{display:"flex",alignItems:"center",gap:10,padding:"10px 0",borderBottom:`1px solid ${C.border}`,flexWrap:"wrap"}}>
              <div style={{width:32,height:32,borderRadius:6,background:C.red,display:"flex",alignItems:"center",justifyContent:"center",fontWeight:900,color:C.white,fontSize:11,flexShrink:0}}>{a.nombre[0]}{a.apellido[0]}</div>
              <div style={{flex:1,minWidth:100}}><div style={{color:C.white,fontWeight:600,fontSize:12}}>{a.apellido}, {a.nombre}</div><div style={{color:C.gray,fontSize:10}}>{a.disciplina} · {plan?.label?.split(" ")[0]} · Vto: {vto||"—"}</div></div>
              <Pill text={`$${PRECIOS[a.disciplina]}`} color={C.success}/>
              {sus?.tipo==="tarjeta"?<Pill text={`${sus.sesiones_restantes} clases`} color={sinS?C.red:C.white}/>:dl!==null&&<Pill text={venc?"Vencido":`${dl}d`} color={venc?C.red:dl<=7?C.warning:C.success}/>}
              {(venc||dl<=7)&&<Btn small color={C.success} onClick={()=>renew(a)}>↺ Renovar</Btn>}
            </div>
          );
        })}
      </Card>
    </div>
  );
}

// ── USUARIOS (solo admin) ─────────────────────────────────────────
function Usuarios(){
  const [per,setPer]=useState([]);const [busy,setBusy]=useState(true);
  const [showF,setShowF]=useState(false);const [err,setErr]=useState("");
  const [editU,setEditU]=useState(null);
  const ef={nombre:"",apellido:"",email:"",password:"",rol:"instructor",disciplina:DISCIPLINAS[0]};const [form,setForm]=useState(ef);
  const load=async()=>{setBusy(true);const{data}=await sb.from("perfiles").select("*").order("nombre");setPer(data||[]);setBusy(false);};
  useEffect(()=>{load();},[]);
  const save=async()=>{
    if(!form.nombre||!form.email||!form.password){setErr("Completá todos los campos");return;}setErr("");
    const{error}=await sb.auth.signUp({email:form.email,password:form.password,options:{data:{nombre:form.nombre,apellido:form.apellido,rol:form.rol,disciplina:form.rol==="instructor"?form.disciplina:null}}});
    if(error){setErr(error.message);return;}
    setForm(ef);setShowF(false);setTimeout(load,1500);
  };
  const saveEdit=async()=>{
    if(!editU)return;
    await sb.from("perfiles").update({nombre:editU.nombre,apellido:editU.apellido,rol:editU.rol,disciplina:editU.rol==="instructor"?editU.disciplina:null}).eq("id",editU.id);
    setEditU(null);load();
  };
  const del=async(id)=>{if(!window.confirm("¿Eliminar usuario?"))return;await sb.from("perfiles").delete().eq("id",id);load();};
  if(busy)return <Loader/>;
  return(
    <div>
      <PageTitle title="Usuarios" action={<Btn color={C.red} onClick={()=>{setShowF(true);setForm(ef);setErr("");}}>+ Nuevo</Btn>}/>
      {showF&&(
        <Card accent={C.red} style={{marginBottom:14}}>
          <div style={{color:C.red,fontWeight:700,marginBottom:12,fontSize:11,letterSpacing:1,textTransform:"uppercase"}}>Nuevo Usuario</div>
          {err&&<><ErrBox msg={err}/><div style={{height:10}}/></>}
          <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(150px,1fr))",gap:10}}>
            <Inp label="Nombre" value={form.nombre} onChange={e=>setForm(p=>({...p,nombre:e.target.value}))}/>
            <Inp label="Apellido" value={form.apellido} onChange={e=>setForm(p=>({...p,apellido:e.target.value}))}/>
            <Inp label="Email" type="email" value={form.email} onChange={e=>setForm(p=>({...p,email:e.target.value}))}/>
            <Inp label="Contraseña" type="password" value={form.password} onChange={e=>setForm(p=>({...p,password:e.target.value}))}/>
            <Sel label="Rol" value={form.rol} onChange={e=>setForm(p=>({...p,rol:e.target.value}))}><option value="instructor">Instructor</option><option value="admin">Administrador</option></Sel>
            {form.rol==="instructor"&&<Sel label="Disciplina" value={form.disciplina} onChange={e=>setForm(p=>({...p,disciplina:e.target.value}))}>{DISCIPLINAS.map(d=><option key={d}>{d}</option>)}<option value="ambas">Ambas</option></Sel>}
          </div>
          <div style={{display:"flex",gap:10,marginTop:12,flexWrap:"wrap"}}><Btn color={C.red} onClick={save}>Crear</Btn><Btn outline onClick={()=>setShowF(false)}>Cancelar</Btn></div>
        </Card>
      )}
      {editU&&(
        <Card accent={C.warning} style={{marginBottom:14}}>
          <div style={{color:C.warning,fontWeight:700,marginBottom:12,fontSize:11,letterSpacing:1,textTransform:"uppercase"}}>Editar Usuario</div>
          <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(150px,1fr))",gap:10}}>
            <Inp label="Nombre" value={editU.nombre} onChange={e=>setEditU(p=>({...p,nombre:e.target.value}))}/>
            <Inp label="Apellido" value={editU.apellido||""} onChange={e=>setEditU(p=>({...p,apellido:e.target.value}))}/>
            <Sel label="Rol" value={editU.rol} onChange={e=>setEditU(p=>({...p,rol:e.target.value}))}><option value="alumno">Alumno</option><option value="instructor">Instructor</option><option value="admin">Administrador</option></Sel>
            {editU.rol==="instructor"&&<Sel label="Disciplina" value={editU.disciplina||DISCIPLINAS[0]} onChange={e=>setEditU(p=>({...p,disciplina:e.target.value}))}>{DISCIPLINAS.map(d=><option key={d}>{d}</option>)}<option value="ambas">Ambas</option></Sel>}
          </div>
          <div style={{display:"flex",gap:10,marginTop:12,flexWrap:"wrap"}}>
            <Btn color={C.warning} onClick={saveEdit}>Guardar</Btn>
            <Btn outline color={C.warning} onClick={()=>setEditU(null)}>Cancelar</Btn>
            <Btn color={C.red} small outline onClick={()=>del(editU.id)}>✕ Eliminar</Btn>
          </div>
        </Card>
      )}
      <div style={{display:"flex",flexDirection:"column",gap:6}}>
        {per.map(u=>(
          <Card key={u.id}>
            <div style={{display:"flex",alignItems:"center",gap:10,flexWrap:"wrap"}}>
              <div style={{width:36,height:36,borderRadius:6,background:u.rol==="admin"?C.red:C.surface2,border:`1px solid ${C.border}`,display:"flex",alignItems:"center",justifyContent:"center",fontWeight:900,color:C.white,fontSize:13,flexShrink:0}}>{u.nombre?.[0]}</div>
              <div style={{flex:1,minWidth:0}}><div style={{color:C.white,fontWeight:700,fontSize:13}}>{u.nombre} {u.apellido}</div><div style={{color:C.gray,fontSize:11}}>{u.email}</div></div>
              <div style={{display:"flex",gap:5,flexWrap:"wrap"}}><Pill text={u.rol} color={rColor(u.rol)}/>{u.disciplina&&<Pill text={u.disciplina} color={dcColor(u.disciplina)}/>}</div>
              <Btn small outline onClick={()=>setEditU({...u})}>✏ Editar</Btn>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

// ── VISTAS ALUMNO ─────────────────────────────────────────────────
function MiMembresia({perfil}){
  const [a,setA]=useState(null);const [busy,setBusy]=useState(true);const [editMode,setEditMode]=useState(false);const [editF,setEditF]=useState({});
  const load=async()=>{const{data}=await sb.from("alumnos").select("*,suscripciones(*)").eq("user_id",perfil.id).single();setA(data);setBusy(false);};
  useEffect(()=>{load();},[perfil]);
  const saveEdit=async()=>{await sb.from("alumnos").update({telefono:editF.telefono,fecha_nacimiento:editF.fecha_nacimiento,peso:editF.peso?+editF.peso:null,estatura:editF.estatura?+editF.estatura:null}).eq("id",a.id);setEditMode(false);load();};
  if(busy)return <Loader/>;
  if(!a)return <div style={{color:C.gray,padding:40,textAlign:"center",fontSize:12}}>Perfil no encontrado — contactá al administrador</div>;
  const sus=a.suscripciones?.[0];const plan=sus?PLANES[sus.tipo]:null;const vto=sus?addDays(sus.inicio,plan.dias):null;const dl=vto?dLeft(vto):null;const dc=dcColor(a.disciplina);const venc=dl!==null&&dl<=0;const sinS=sus?.tipo==="tarjeta"&&sus.sesiones_restantes<=0;const edad=calcEdad(a.fecha_nacimiento);
  return(
    <div>
      <PageTitle title="Mi Membresía" action={<Btn small outline onClick={()=>{setEditMode(!editMode);setEditF({telefono:a.telefono||"",fecha_nacimiento:a.fecha_nacimiento||"",peso:a.peso||"",estatura:a.estatura||""});}}>✏ Editar mis datos</Btn>}/>
      {editMode&&(
        <Card accent={C.warning} style={{marginBottom:14}}>
          <div style={{color:C.warning,fontWeight:700,marginBottom:12,fontSize:11,letterSpacing:1,textTransform:"uppercase"}}>Mis datos</div>
          <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(150px,1fr))",gap:10}}>
            <Inp label="Teléfono" value={editF.telefono} onChange={e=>setEditF(p=>({...p,telefono:e.target.value}))}/>
            <Inp label="Fecha nacimiento" type="date" value={editF.fecha_nacimiento} onChange={e=>setEditF(p=>({...p,fecha_nacimiento:e.target.value}))}/>
            <Inp label="Peso kg" type="number" value={editF.peso} onChange={e=>setEditF(p=>({...p,peso:e.target.value}))}/>
            <Inp label="Estatura cm" type="number" value={editF.estatura} onChange={e=>setEditF(p=>({...p,estatura:e.target.value}))}/>
          </div>
          <div style={{display:"flex",gap:10,marginTop:12,flexWrap:"wrap"}}><Btn color={C.warning} onClick={saveEdit}>Guardar</Btn><Btn outline color={C.warning} onClick={()=>setEditMode(false)}>Cancelar</Btn></div>
        </Card>
      )}
      <div style={{background:`linear-gradient(135deg,#1a0000,#111)`,border:`1px solid ${C.red}`,borderRadius:12,padding:20,marginBottom:16}}>
        <div style={{display:"flex",alignItems:"center",gap:14,marginBottom:14,flexWrap:"wrap"}}>
          <div style={{width:50,height:50,borderRadius:8,background:C.red,display:"flex",alignItems:"center",justifyContent:"center",fontWeight:900,color:C.white,fontSize:20,flexShrink:0}}>{a.nombre[0]}{a.apellido[0]}</div>
          <div><div style={{color:C.white,fontSize:18,fontWeight:900}}>{a.nombre} {a.apellido}</div><div style={{display:"flex",gap:6,marginTop:4,flexWrap:"wrap"}}><Pill text={a.disciplina} color={dc}/><Pill text={`🕐 ${a.horario}`} color={C.gray}/></div></div>
        </div>
        <div style={{background:"#00000044",borderRadius:8,padding:12}}>
          <div style={{color:C.gray,fontSize:10,letterSpacing:1,textTransform:"uppercase",marginBottom:8}}>Estado de Membresía</div>
          <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(110px,1fr))",gap:10}}>
            {[["Plan",plan?.label?.split(" ")[0]||"—"],["Inicio",sus?.inicio||"—"],["Vencimiento",vto||"—"]].map(([l,v])=>(
              <div key={l}><div style={{color:C.gray,fontSize:10,letterSpacing:1,textTransform:"uppercase"}}>{l}</div><div style={{color:C.white,fontWeight:700,fontSize:13,marginTop:2}}>{v}</div></div>
            ))}
            {sus?.tipo==="tarjeta"?(
              <div><div style={{color:C.gray,fontSize:10,letterSpacing:1,textTransform:"uppercase"}}>Clases rest.</div><div style={{color:sinS?C.red:C.success,fontWeight:900,fontSize:22,marginTop:2}}>{sus.sesiones_restantes}</div></div>
            ):(
              <div><div style={{color:C.gray,fontSize:10,letterSpacing:1,textTransform:"uppercase"}}>Días rest.</div><div style={{color:venc?C.red:dl<=7?C.warning:C.success,fontWeight:900,fontSize:22,marginTop:2}}>{dl!==null?dl:"—"}</div></div>
            )}
          </div>
          {(venc||sinS)&&<div style={{marginTop:10,padding:"8px 12px",background:`${C.red}22`,borderRadius:6,color:C.red,fontSize:12,fontWeight:700}}>⚠ Membresía vencida — contactá a tu instructor para renovar</div>}
          {dl!==null&&dl<=7&&dl>0&&<div style={{marginTop:10,padding:"8px 12px",background:`${C.warning}22`,borderRadius:6,color:C.warning,fontSize:12,fontWeight:700}}>⚠ Vence en {dl} días</div>}
        </div>
      </div>
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(120px,1fr))",gap:10}}>
        <StatBox icon="🎂" label="Edad" value={edad?`${edad}a`:"—"} color={C.white}/>
        <StatBox icon="⚖️" label="Peso" value={a.peso?`${a.peso}kg`:"—"} color={C.success}/>
        <StatBox icon="📏" label="Estatura" value={a.estatura?`${a.estatura}cm`:"—"} color={C.white}/>
        <StatBox icon="💰" label="Membresía" value={`$${PRECIOS[a.disciplina]}`} color={C.red} sub="USD / período"/>
      </div>
    </div>
  );
}

function MiRutina({perfil}){
  const [rut,setRut]=useState([]);const [mostrar,setMostrar]=useState(true);const [busy,setBusy]=useState(true);
  useEffect(()=>{(async()=>{const{data:a}=await sb.from("alumnos").select("id,mostrar_rutina").eq("user_id",perfil.id).single();if(!a){setBusy(false);return;}setMostrar(a.mostrar_rutina!==false);const{data}=await sb.from("rutinas").select("*,rutinas_alumnos!inner(alumno_id)").eq("rutinas_alumnos.alumno_id",a.id);setRut(data||[]);setBusy(false);})();},[perfil]);
  if(busy)return <Loader/>;
  if(!mostrar)return <Card><div style={{color:C.gray,textAlign:"center",padding:40,fontSize:12}}>Tu instructor aún no ha activado esta función para vos</div></Card>;
  return(
    <div>
      <PageTitle title="Mi Rutina"/>
      {rut.length===0?<Card><div style={{color:C.gray,textAlign:"center",padding:40,fontSize:12}}>Sin rutinas asignadas aún</div></Card>:rut.map(r=>(
        <Card key={r.id} accent={C.red} style={{marginBottom:14}}>
          <div style={{color:C.white,fontWeight:900,fontSize:16,marginBottom:6}}>{r.nombre}</div>
          <div style={{display:"flex",gap:6,marginBottom:12,flexWrap:"wrap"}}><Pill text={r.disciplina} color={dcColor(r.disciplina)}/>{r.nivel&&<Pill text={r.nivel} color={C.gray}/>}</div>
          {r.descripcion&&<p style={{color:C.gray,fontSize:13,margin:"0 0 10px",lineHeight:1.6}}>{r.descripcion}</p>}
          <div style={{display:"flex",flexDirection:"column",gap:4}}>{r.ejercicios?.map((e,i)=><div key={i} style={{color:C.white,fontSize:13,padding:"9px 12px",background:C.surface2,borderRadius:6,borderLeft:`3px solid ${C.red}`,display:"flex",gap:10}}><span style={{color:C.red,fontWeight:700,minWidth:22,flexShrink:0}}>{i+1}.</span>{e}</div>)}</div>
        </Card>
      ))}
    </div>
  );
}

function MiNutricion({perfil}){
  const [pl,setPl]=useState([]);const [mostrar,setMostrar]=useState(true);const [busy,setBusy]=useState(true);
  useEffect(()=>{(async()=>{const{data:a}=await sb.from("alumnos").select("id,mostrar_nutricion").eq("user_id",perfil.id).single();if(!a){setBusy(false);return;}setMostrar(a.mostrar_nutricion!==false);const{data}=await sb.from("nutricion").select("*,nutricion_alumnos!inner(alumno_id)").eq("nutricion_alumnos.alumno_id",a.id);setPl(data||[]);setBusy(false);})();},[perfil]);
  if(busy)return <Loader/>;
  if(!mostrar)return <Card><div style={{color:C.gray,textAlign:"center",padding:40,fontSize:12}}>Tu instructor aún no ha activado esta función para vos</div></Card>;
  return(
    <div>
      <PageTitle title="Mi Nutrición"/>
      {pl.length===0?<Card><div style={{color:C.gray,textAlign:"center",padding:40,fontSize:12}}>Sin planes asignados aún</div></Card>:pl.map(n=>(
        <Card key={n.id} accent={C.success} style={{marginBottom:14}}>
          <div style={{color:C.white,fontWeight:900,fontSize:16,marginBottom:6}}>🥗 {n.nombre}</div>
          <div style={{display:"flex",gap:6,marginBottom:12,flexWrap:"wrap"}}><Pill text={n.disciplina} color={dcColor(n.disciplina)}/>{n.calorias&&<Pill text={`${n.calorias} kcal/día`} color={C.warning}/>}</div>
          <div style={{display:"flex",flexDirection:"column",gap:4}}>{n.comidas?.map((c,i)=><div key={i} style={{color:C.white,fontSize:13,padding:"9px 12px",background:C.surface2,borderRadius:6,borderLeft:`3px solid ${C.success}`}}>{c}</div>)}</div>
          {n.tips&&<div style={{marginTop:10,padding:"10px 12px",background:`${C.success}11`,borderRadius:6,color:C.success,fontSize:13}}>💡 {n.tips}</div>}
        </Card>
      ))}
    </div>
  );
}

function MisAsistencias({perfil}){
  const [as,setAs]=useState([]);const [busy,setBusy]=useState(true);
  useEffect(()=>{(async()=>{const{data:a}=await sb.from("alumnos").select("id").eq("user_id",perfil.id).single();if(!a){setBusy(false);return;}const{data}=await sb.from("asistencias").select("*").eq("alumno_id",a.id).order("fecha",{ascending:false}).limit(60);setAs(data||[]);setBusy(false);})();},[perfil]);
  if(busy)return <Loader/>;
  return(
    <div>
      <PageTitle title="Mis Asistencias"/>
      <div style={{marginBottom:14}}><StatBox icon="📅" label="Total clases" value={as.length} color={C.success}/></div>
      <Card>
        {as.length===0?<div style={{color:C.gray,textAlign:"center",padding:40,fontSize:12}}>Sin asistencias registradas</div>:as.map(a=>(
          <div key={a.id} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"9px 0",borderBottom:`1px solid ${C.border}`}}>
            <span style={{color:C.white,fontSize:13,fontWeight:600}}>📅 {a.fecha}</span>
            <span style={{color:C.success,fontSize:13}}>🕐 {a.hora}</span>
          </div>
        ))}
      </Card>
    </div>
  );
}

// ── PROGRESO ──────────────────────────────────────────────────────
function MiProgreso({perfil,isStaff=false,alumnoIdProp=null}){
  const [alumnoId,setAlumnoId]=useState(null);const [registros,setRegistros]=useState([]);const [busy,setBusy]=useState(true);
  const [showF,setShowF]=useState(false);const [form,setForm]=useState({mes:"",peso:"",cintura:"",cadera:"",pecho:"",notas:""});
  const fileRef=useRef();const [uploading,setUploading]=useState(false);

  useEffect(()=>{(async()=>{
    let aId=alumnoIdProp;
    if(!aId){const{data:a}=await sb.from("alumnos").select("id").eq("user_id",perfil.id).single();aId=a?.id;}
    if(!aId){setBusy(false);return;}
    setAlumnoId(aId);
    const{data}=await sb.from("progreso").select("*").eq("alumno_id",aId).order("created_at",{ascending:false});
    setRegistros(data||[]);setBusy(false);
  })();},[perfil,alumnoIdProp]);

  const save=async()=>{
    if(!form.mes||!alumnoId)return;
    await sb.from("progreso").insert({alumno_id:alumnoId,mes:form.mes,peso:form.peso?+form.peso:null,cintura:form.cintura?+form.cintura:null,cadera:form.cadera?+form.cadera:null,pecho:form.pecho?+form.pecho:null,notas:form.notas||null});
    setForm({mes:"",peso:"",cintura:"",cadera:"",pecho:"",notas:""});setShowF(false);
    const{data}=await sb.from("progreso").select("*").eq("alumno_id",alumnoId).order("created_at",{ascending:false});setRegistros(data||[]);
  };

  if(busy)return <Loader/>;
  return(
    <div>
      <PageTitle title="Mi Progreso" action={<Btn small onClick={()=>setShowF(s=>!s)}>+ Registrar</Btn>}/>
      {showF&&(
        <Card accent={C.success} style={{marginBottom:14}}>
          <div style={{color:C.success,fontWeight:700,marginBottom:12,fontSize:11,letterSpacing:1,textTransform:"uppercase"}}>Nuevo Registro</div>
          <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(130px,1fr))",gap:10}}>
            <Inp label="Mes/Período" value={form.mes} onChange={e=>setForm(p=>({...p,mes:e.target.value}))} placeholder="Ej: Abril 2026"/>
            <Inp label="Peso (kg)" type="number" value={form.peso} onChange={e=>setForm(p=>({...p,peso:e.target.value}))}/>
            <Inp label="Cintura (cm)" type="number" value={form.cintura} onChange={e=>setForm(p=>({...p,cintura:e.target.value}))}/>
            <Inp label="Cadera (cm)" type="number" value={form.cadera} onChange={e=>setForm(p=>({...p,cadera:e.target.value}))}/>
            <Inp label="Pecho (cm)" type="number" value={form.pecho} onChange={e=>setForm(p=>({...p,pecho:e.target.value}))}/>
          </div>
          <div style={{marginTop:10}}><label style={{color:C.gray,fontSize:11,display:"block",marginBottom:4,letterSpacing:1,textTransform:"uppercase"}}>Notas</label><textarea value={form.notas} onChange={e=>setForm(p=>({...p,notas:e.target.value}))} rows={2} style={{width:"100%",background:C.surface2,border:`1px solid ${C.border}`,borderRadius:6,padding:"8px 10px",color:C.white,fontSize:12,outline:"none",resize:"vertical",boxSizing:"border-box",fontFamily:"inherit"}}/></div>
          <div style={{display:"flex",gap:10,marginTop:12,flexWrap:"wrap"}}><Btn color={C.success} onClick={save}>Guardar</Btn><Btn outline color={C.success} onClick={()=>setShowF(false)}>Cancelar</Btn></div>
        </Card>
      )}
      {registros.length===0
        ?<Card><div style={{color:C.gray,textAlign:"center",padding:40,fontSize:12}}>Sin registros de progreso aún</div></Card>
        :registros.map((r,i)=>(
          <Card key={r.id} style={{marginBottom:10,borderLeft:`3px solid ${C.success}`}}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:10,flexWrap:"wrap",gap:6}}>
              <div style={{color:C.white,fontWeight:700,fontSize:14}}>{r.mes}</div>
              <div style={{color:C.gray,fontSize:11}}>{r.created_at?.split("T")[0]}</div>
            </div>
            <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(90px,1fr))",gap:8}}>
              {[["⚖️ Peso",r.peso?""+r.peso+"kg":"—"],["📏 Cintura",r.cintura?""+r.cintura+"cm":"—"],["📏 Cadera",r.cadera?""+r.cadera+"cm":"—"],["📏 Pecho",r.pecho?""+r.pecho+"cm":"—"]].map(([l,v])=>(
                <div key={l} style={{background:C.surface2,borderRadius:6,padding:"8px 10px"}}>
                  <div style={{color:C.gray,fontSize:10}}>{l}</div>
                  <div style={{color:C.white,fontWeight:700,fontSize:13,marginTop:2}}>{v}</div>
                </div>
              ))}
            </div>
            {i>0&&registros[i-1]?.peso&&r.peso&&(
              <div style={{marginTop:8,color:r.peso<registros[i-1].peso?C.success:C.warning,fontSize:12,fontWeight:600}}>
                {r.peso<registros[i-1].peso?"↓":"↑"} {Math.abs(r.peso-registros[i-1].peso).toFixed(1)} kg vs período anterior
              </div>
            )}
            {r.notas&&<div style={{marginTop:8,color:C.gray,fontSize:12}}>📝 {r.notas}</div>}
          </Card>
        ))}
    </div>
  );
}

// ── APP ROOT ──────────────────────────────────────────────────────
export default function App(){
  const [user,setUser]=useState(null);const [perfil,setPerfil]=useState(null);const [view,setView]=useState("dashboard");const [init,setInit]=useState(true);
  useEffect(()=>{
    sb.auth.getSession().then(({data:{session}})=>{
      if(session){sb.from("perfiles").select("*").eq("id",session.user.id).single().then(({data:p})=>{setUser(session.user);setPerfil(p);setView(p?.rol==="alumno"?"mi-perfil":"dashboard");});}
      setInit(false);
    });
    sb.auth.onAuthStateChange((_,s)=>{if(!s){setUser(null);setPerfil(null);}});
  },[]);
  const login=({user:u,perfil:p})=>{setUser(u);setPerfil(p);setView(p?.rol==="alumno"?"mi-perfil":"dashboard");};
  const logout=async()=>{await sb.auth.signOut();setUser(null);setPerfil(null);setView("dashboard");};
  if(init)return <div style={{minHeight:"100vh",background:C.bg,display:"flex",alignItems:"center",justifyContent:"center",color:C.gray,fontFamily:"system-ui",letterSpacing:2,fontSize:12}}>CARGANDO...</div>;
  if(!user||!perfil)return <Login onLogin={login}/>;
  return(
    <Layout perfil={perfil} view={view} setView={setView} onLogout={logout}>
      {view==="dashboard"       &&perfil.rol!=="alumno"&&<Dashboard perfil={perfil}/>}
      {view==="alumnos"         &&perfil.rol!=="alumno"&&<Alumnos perfil={perfil}/>}
      {view==="asistencia"      &&perfil.rol!=="alumno"&&<Asistencia perfil={perfil}/>}
      {view==="rutinas"         &&perfil.rol!=="alumno"&&<Rutinas perfil={perfil}/>}
      {view==="nutricion"       &&perfil.rol!=="alumno"&&<Nutricion perfil={perfil}/>}
      {view==="pagos"           &&perfil.rol==="admin" &&<Pagos/>}
      {view==="usuarios"        &&perfil.rol==="admin" &&<Usuarios/>}
      {view==="mi-perfil"       &&perfil.rol==="alumno"&&<MiMembresia perfil={perfil}/>}
      {view==="mi-rutina"       &&perfil.rol==="alumno"&&<MiRutina perfil={perfil}/>}
      {view==="mi-nutricion"    &&perfil.rol==="alumno"&&<MiNutricion perfil={perfil}/>}
      {view==="mis-asistencias" &&perfil.rol==="alumno"&&<MisAsistencias perfil={perfil}/>}
      {view==="mi-progreso"     &&perfil.rol==="alumno"&&<MiProgreso perfil={perfil}/>}
    </Layout>
  );
}

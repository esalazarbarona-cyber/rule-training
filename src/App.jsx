import { useState, useEffect, useCallback } from "react";
import { createClient } from "@supabase/supabase-js";

const sb = createClient(
  "https://vpaselncxhpvgqqpmzgm.supabase.co",
  "sb_publishable_Po6AtbPkAQmg2qKTVlFQpQ_mwLDPiWk"
);

const DISCIPLINAS = ["Strong","Calistenia"];
const HORARIOS    = ["08:00","16:30","18:00","19:30"];
const PLANES = {
  mensual: { label:"Mensual", dias:30, sesiones:null, precio:{ Strong:35, Calistenia:45 } },
  tarjeta: { label:"Tarjeta", dias:45, sesiones:20,  precio:{ Strong:35, Calistenia:45 } },
};

const hoy     = () => new Date().toISOString().split("T")[0];
const addDays = (d,n) => { const x=new Date(d); x.setDate(x.getDate()+n); return x.toISOString().split("T")[0]; };
const dLeft   = (v)  => Math.ceil((new Date(v)-new Date())/86400000);
const dcColor = (d)  => d==="Strong"?"#e63946":"#ffffff";
const rColor  = (r)  => r==="admin"?"#e63946":r==="instructor"?"#aaaaaa":"#ffffff";

// BASE STYLES
const C = {
  bg: "#0a0a0a",
  surface: "#111111",
  surface2: "#1a1a1a",
  border: "#222222",
  borderHover: "#e63946",
  red: "#e63946",
  white: "#ffffff",
  gray: "#888888",
  grayDark: "#444444",
  success: "#22c55e",
  warning: "#f59e0b",
};

function Pill({text,color="#888"}){
  return <span style={{background:`${color}18`,color,border:`1px solid ${color}33`,borderRadius:4,padding:"2px 8px",fontSize:10,fontWeight:700,whiteSpace:"nowrap",letterSpacing:1,textTransform:"uppercase"}}>{text}</span>;
}

function Card({children,accent,style:s={}}){
  return <div style={{background:C.surface,border:`1px solid ${accent?accent+"55":C.border}`,borderRadius:8,padding:20,...s}}>{children}</div>;
}

function Inp({label,...p}){
  return(
    <div>
      {label&&<label style={{color:C.gray,fontSize:11,display:"block",marginBottom:4,letterSpacing:1,textTransform:"uppercase"}}>{label}</label>}
      <input {...p} style={{width:"100%",background:C.surface2,border:`1px solid ${C.border}`,borderRadius:6,padding:"10px 12px",color:C.white,fontSize:13,outline:"none",boxSizing:"border-box",fontFamily:"inherit",...p.style}}
        onFocus={e=>e.target.style.borderColor=C.red}
        onBlur={e=>e.target.style.borderColor=C.border}
      />
    </div>
  );
}

function Sel({label,children,...p}){
  return(
    <div>
      {label&&<label style={{color:C.gray,fontSize:11,display:"block",marginBottom:4,letterSpacing:1,textTransform:"uppercase"}}>{label}</label>}
      <select {...p} style={{width:"100%",background:C.surface2,border:`1px solid ${C.border}`,borderRadius:6,padding:"10px 12px",color:C.white,fontSize:13,outline:"none",boxSizing:"border-box",fontFamily:"inherit"}}>{children}</select>
    </div>
  );
}

function Btn({children,color=C.red,outline,small,full,...p}){
  return(
    <button {...p}
      style={{background:outline?"transparent":color,color:outline?color:color===C.white?"#000":C.white,border:`1px solid ${color}`,borderRadius:6,padding:small?"6px 14px":"10px 24px",fontWeight:700,cursor:p.disabled?"not-allowed":"pointer",fontSize:small?11:13,opacity:p.disabled?.4:1,whiteSpace:"nowrap",letterSpacing:1,textTransform:"uppercase",width:full?"100%":"auto",fontFamily:"inherit",...p.style}}
      onMouseEnter={e=>{if(!p.disabled){e.currentTarget.style.opacity="0.8";}}}
      onMouseLeave={e=>{if(!p.disabled){e.currentTarget.style.opacity="1";}}}
    >
      {children}
    </button>
  );
}

function StatBox({icon,label,value,color=C.red,sub}){
  return(
    <div style={{background:C.surface,border:`1px solid ${C.border}`,borderRadius:8,padding:"18px 20px",borderLeft:`3px solid ${color}`}}>
      <div style={{fontSize:20,marginBottom:6}}>{icon}</div>
      <div style={{color:C.gray,fontSize:10,letterSpacing:1,textTransform:"uppercase",marginBottom:4}}>{label}</div>
      <div style={{color,fontSize:26,fontWeight:900,lineHeight:1,fontVariantNumeric:"tabular-nums"}}>{value}</div>
      {sub&&<div style={{color:C.grayDark,fontSize:11,marginTop:4}}>{sub}</div>}
    </div>
  );
}

function Loader(){return <div style={{display:"flex",alignItems:"center",justifyContent:"center",padding:60,color:C.gray,letterSpacing:2,fontSize:12}}>CARGANDO...</div>;}
function ErrBox({msg}){return <div style={{background:"#e6394611",border:`1px solid ${C.red}44`,borderRadius:6,padding:"12px 16px",color:C.red,fontSize:13}}>⚠ {msg}</div>;}

// LOGO
function Logo({size=1}){
  return(
    <div style={{display:"flex",alignItems:"center",gap:8*size}}>
      <div style={{width:32*size,height:32*size,background:C.red,borderRadius:4,display:"flex",alignItems:"center",justifyContent:"center",fontWeight:900,color:C.white,fontSize:14*size,letterSpacing:-1}}>RT</div>
      <div>
        <div style={{color:C.white,fontWeight:900,fontSize:14*size,letterSpacing:2,lineHeight:1}}>RULE</div>
        <div style={{color:C.red,fontWeight:900,fontSize:10*size,letterSpacing:4,lineHeight:1}}>TRAINING</div>
      </div>
    </div>
  );
}

// LOGIN
function Login({onLogin}){
  const [email,setEmail]=useState("");
  const [pass,setPass]=useState("");
  const [err,setErr]=useState("");
  const [busy,setBusy]=useState(false);

  const go=async()=>{
    setBusy(true);setErr("");
    const{data,error}=await sb.auth.signInWithPassword({email,password:pass});
    if(error){setErr("Email o contraseña incorrectos");setBusy(false);return;}
    const{data:p}=await sb.from("perfiles").select("*").eq("id",data.user.id).single();
    onLogin({user:data.user,perfil:p});
    setBusy(false);
  };

  return(
    <div style={{minHeight:"100vh",background:C.bg,display:"flex",fontFamily:"'Segoe UI',system-ui,sans-serif"}}>
      {/* Left panel */}
      <div style={{flex:1,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",padding:40,background:"#0d0d0d",borderRight:`1px solid ${C.border}`}}>
        <div style={{maxWidth:360,width:"100%",display:"flex",flexDirection:"column",gap:32}}>
          <Logo size={1.4}/>
          <div>
            <div style={{color:C.white,fontSize:28,fontWeight:900,letterSpacing:-0.5,lineHeight:1.2}}>Bienvenido de vuelta</div>
            <div style={{color:C.gray,fontSize:13,marginTop:8}}>Ingresá para gestionar tu gimnasio</div>
          </div>
          <div style={{display:"flex",flexDirection:"column",gap:16}}>
            <Inp label="Email" type="email" value={email} onChange={e=>{setEmail(e.target.value);setErr("");}} placeholder="tu@email.com"/>
            <Inp label="Contraseña" type="password" value={pass} onChange={e=>{setPass(e.target.value);setErr("");}} placeholder="••••••••" onKeyDown={e=>e.key==="Enter"&&go()}/>
            {err&&<ErrBox msg={err}/>}
            <Btn onClick={go} disabled={busy} full>{busy?"INGRESANDO...":"INGRESAR"}</Btn>
          </div>
        </div>
      </div>
      {/* Right panel */}
      <div style={{flex:1,background:`linear-gradient(135deg, #0d0d0d 0%, #1a0000 50%, #0d0d0d 100%)`,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",padding:40,position:"relative",overflow:"hidden"}}>
        <div style={{position:"absolute",top:"20%",left:"10%",width:200,height:200,borderRadius:"50%",border:`1px solid ${C.red}22`,opacity:.5}}/>
        <div style={{position:"absolute",bottom:"20%",right:"10%",width:300,height:300,borderRadius:"50%",border:`1px solid ${C.red}11`,opacity:.5}}/>
        <div style={{position:"relative",textAlign:"center"}}>
          <div style={{fontSize:64,marginBottom:16}}>🏋️</div>
          <div style={{color:C.white,fontSize:32,fontWeight:900,letterSpacing:-1,lineHeight:1.1}}>STRONG.<br/>CALISTENIA.<br/>RESULTADOS.</div>
          <div style={{color:C.gray,fontSize:13,marginTop:16,maxWidth:280}}>Sistema de gestión integral para instructores, alumnos y administradores.</div>
        </div>
      </div>
    </div>
  );
}

// LAYOUT
function Layout({perfil,view,setView,onLogout,children}){
  const isAlumno=perfil.rol==="alumno";
  const nav=isAlumno?[
    {id:"mi-perfil",icon:"👤",label:"Mi Perfil"},
    {id:"mi-rutina",icon:"💪",label:"Mi Rutina"},
    {id:"mi-nutricion",icon:"🥗",label:"Nutrición"},
    {id:"mis-asistencias",icon:"📅",label:"Asistencias"},
  ]:[
    {id:"dashboard",icon:"◼",label:"Panel"},
    {id:"alumnos",icon:"◼",label:"Alumnos"},
    {id:"asistencia",icon:"◼",label:"Asistencia"},
    {id:"rutinas",icon:"◼",label:"Rutinas"},
    {id:"nutricion",icon:"◼",label:"Nutrición"},
    ...(perfil.rol==="admin"?[{id:"pagos",icon:"◼",label:"Pagos"},{id:"usuarios",icon:"◼",label:"Usuarios"}]:[]),
  ];

  return(
    <div style={{minHeight:"100vh",background:C.bg,display:"flex",fontFamily:"'Segoe UI',system-ui,sans-serif"}}>
      {/* Sidebar */}
      <div style={{width:220,background:C.surface,borderRight:`1px solid ${C.border}`,display:"flex",flexDirection:"column",flexShrink:0}}>
        <div style={{padding:"24px 20px 20px",borderBottom:`1px solid ${C.border}`}}>
          <Logo/>
        </div>
        <div style={{padding:"16px 12px",borderBottom:`1px solid ${C.border}`}}>
          <div style={{display:"flex",alignItems:"center",gap:10}}>
            <div style={{width:36,height:36,borderRadius:6,background:C.red,display:"flex",alignItems:"center",justifyContent:"center",fontWeight:900,color:C.white,fontSize:14,flexShrink:0}}>{perfil.nombre?.[0]}</div>
            <div style={{overflow:"hidden"}}>
              <div style={{color:C.white,fontSize:13,fontWeight:700,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{perfil.nombre}</div>
              <Pill text={perfil.rol} color={rColor(perfil.rol)}/>
            </div>
          </div>
        </div>
        <nav style={{flex:1,padding:"12px 8px",display:"flex",flexDirection:"column",gap:2}}>
          {nav.map(n=>{
            const a=view===n.id;
            return(
              <button key={n.id} onClick={()=>setView(n.id)} style={{background:a?C.red:"transparent",border:"none",borderRadius:6,padding:"10px 14px",color:a?C.white:C.gray,display:"flex",alignItems:"center",gap:10,cursor:"pointer",fontSize:12,fontWeight:a?700:400,textAlign:"left",letterSpacing:1,textTransform:"uppercase",width:"100%"}}>
                <div style={{width:6,height:6,borderRadius:"50%",background:a?C.white:C.grayDark,flexShrink:0}}/>
                {n.label}
              </button>
            );
          })}
        </nav>
        {perfil.disciplina&&<div style={{padding:"12px 20px",borderTop:`1px solid ${C.border}`}}><Pill text={perfil.disciplina} color={dcColor(perfil.disciplina)}/></div>}
        <div style={{padding:"12px 8px",borderTop:`1px solid ${C.border}`}}>
          <button onClick={onLogout} style={{width:"100%",background:"transparent",border:`1px solid ${C.border}`,borderRadius:6,padding:"8px 12px",color:C.gray,cursor:"pointer",fontSize:11,letterSpacing:1,textTransform:"uppercase",fontFamily:"inherit"}}>
            ← Salir
          </button>
        </div>
      </div>
      {/* Main */}
      <div style={{flex:1,padding:32,overflowY:"auto",maxHeight:"100vh",background:C.bg}}>
        {children}
      </div>
    </div>
  );
}

function PageTitle({title,sub,action}){
  return(
    <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-end",marginBottom:28,flexWrap:"wrap",gap:12}}>
      <div>
        <div style={{color:C.white,fontSize:24,fontWeight:900,letterSpacing:-0.5}}>{title}</div>
        {sub&&<div style={{color:C.gray,fontSize:13,marginTop:4}}>{sub}</div>}
      </div>
      {action}
    </div>
  );
}

// DASHBOARD
function Dashboard({perfil}){
  const [s,setS]=useState({al:0,hoy:0,st:0,ca:0,ing:0});
  const [alertas,setAlertas]=useState([]);
  const [busy,setBusy]=useState(true);

  useEffect(()=>{(async()=>{
    let q=sb.from("alumnos").select("id,nombre,apellido,disciplina,suscripciones(tipo,inicio,sesiones_restantes,activa)");
    if(perfil.rol==="instructor"&&perfil.disciplina!=="ambas")q=q.eq("disciplina",perfil.disciplina);
    const{data:al}=await q;
    if(!al)return;
    const activos=al.filter(a=>a.suscripciones?.[0]?.activa);
    const{data:as}=await sb.from("asistencias").select("id").eq("fecha",hoy());
    const alerts=[];
    activos.forEach(a=>{
      const sus=a.suscripciones?.[0];if(!sus)return;
      const vto=addDays(sus.inicio,PLANES[sus.tipo].dias);const dl=dLeft(vto);
      if(sus.tipo==="tarjeta"&&sus.sesiones_restantes<=3)alerts.push({txt:`${a.nombre} ${a.apellido}`,msg:`${sus.sesiones_restantes} sesiones`,c:C.warning});
      else if(dl<=7&&dl>0)alerts.push({txt:`${a.nombre} ${a.apellido}`,msg:`Vence en ${dl}d`,c:C.warning});
      else if(dl<=0)alerts.push({txt:`${a.nombre} ${a.apellido}`,msg:"Vencido",c:C.red});
    });
    const ing=activos.reduce((s,a)=>{const sus=a.suscripciones?.[0];return sus?s+PLANES[sus.tipo].precio[a.disciplina]:s;},0);
    setS({al:activos.length,hoy:as?.length||0,st:activos.filter(a=>a.disciplina==="Strong").length,ca:activos.filter(a=>a.disciplina==="Calistenia").length,ing});
    setAlertas(alerts);setBusy(false);
  })();},[perfil]);

  if(busy)return <Loader/>;
  return(
    <div>
      <PageTitle title="Panel Principal" sub={new Date().toLocaleDateString("es-EC",{weekday:"long",year:"numeric",month:"long",day:"numeric"})}/>
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(160px,1fr))",gap:14,marginBottom:24}}>
        <StatBox icon="👥" label="Activos" value={s.al} color={C.red}/>
        <StatBox icon="📅" label="Hoy" value={s.hoy} color={C.success}/>
        <StatBox icon="🏋️" label="Strong" value={s.st} color={C.red}/>
        <StatBox icon="🤸" label="Calistenia" value={s.ca} color={C.white}/>
        {perfil.rol==="admin"&&<StatBox icon="💰" label="Ingresos" value={`$${s.ing}`} color={C.success}/>}
      </div>
      {alertas.length>0&&(
        <Card accent={C.warning} style={{marginBottom:24}}>
          <div style={{color:C.warning,fontWeight:700,marginBottom:12,fontSize:12,letterSpacing:1,textTransform:"uppercase"}}>⚠ Requieren atención</div>
          {alertas.map((a,i)=>(
            <div key={i} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"10px 0",borderTop:`1px solid ${C.border}`}}>
              <span style={{color:C.white,fontSize:13}}>{a.txt}</span>
              <Pill text={a.msg} color={a.c}/>
            </div>
          ))}
        </Card>
      )}
      <Card>
        <div style={{color:C.white,fontWeight:700,marginBottom:16,fontSize:12,letterSpacing:1,textTransform:"uppercase"}}>Asistencias de hoy</div>
        <div style={{color:C.gray,fontSize:13}}>Ver módulo de Asistencia para el detalle completo.</div>
      </Card>
    </div>
  );
}

// ALUMNOS
function Alumnos({perfil}){
  const isAdmin=perfil.rol==="admin";
  const [al,setAl]=useState([]);const [busy,setBusy]=useState(true);
  const [search,setSearch]=useState("");const [fd,setFd]=useState("Todas");
  const [showF,setShowF]=useState(false);const [did,setDid]=useState(null);
  const [exF,setExF]=useState({peso:"",estatura:""});const [err,setErr]=useState("");
  const ef={nombre:"",apellido:"",edad:"",telefono:"",horario:HORARIOS[0],disciplina:perfil.disciplina||DISCIPLINAS[0],peso:"",estatura:"",planTipo:"mensual",planInicio:hoy(),email:"",password:""};
  const [form,setForm]=useState(ef);

  const load=useCallback(async()=>{
    setBusy(true);
    let q=sb.from("alumnos").select("*,suscripciones(*)").order("apellido");
    if(perfil.rol==="instructor"&&perfil.disciplina!=="ambas")q=q.eq("disciplina",perfil.disciplina);
    const{data}=await q;setAl(data||[]);setBusy(false);
  },[perfil]);
  useEffect(()=>{load();},[load]);

  const filt=al.filter(a=>`${a.nombre} ${a.apellido}`.toLowerCase().includes(search.toLowerCase())&&(fd==="Todas"||a.disciplina===fd));

  const save=async()=>{
    if(!form.nombre||!form.apellido||!form.telefono){setErr("Completá los campos obligatorios");return;}
    setErr("");
    const emailAlumno=form.email||`${form.nombre.toLowerCase()}.${form.apellido.toLowerCase()}@ruletraining.com`.replace(/\s/g,"");
    const{data:nd}=await sb.auth.signUp({email:emailAlumno,password:form.password||"Alumno123!",options:{data:{nombre:form.nombre,apellido:form.apellido,rol:"alumno"}}});
    const{data:a,error:e}=await sb.from("alumnos").insert({nombre:form.nombre,apellido:form.apellido,edad:form.edad?+form.edad:null,telefono:form.telefono,horario:form.horario,disciplina:form.disciplina,peso:form.peso?+form.peso:null,estatura:form.estatura?+form.estatura:null,user_id:nd?.user?.id||null,creado_por:perfil.id}).select().single();
    if(e){setErr(e.message);return;}
    await sb.from("suscripciones").insert({alumno_id:a.id,tipo:form.planTipo,inicio:form.planInicio,sesiones_restantes:form.planTipo==="tarjeta"?20:null,activa:true});
    setForm(ef);setShowF(false);load();
  };

  const saveEx=async(id)=>{
    await sb.from("alumnos").update({peso:exF.peso?+exF.peso:undefined,estatura:exF.estatura?+exF.estatura:undefined}).eq("id",id);
    setDid(null);load();
  };
  const renew=async(a)=>{const sus=a.suscripciones?.[0];if(!sus)return;await sb.from("suscripciones").update({inicio:hoy(),sesiones_restantes:sus.tipo==="tarjeta"?20:null,activa:true}).eq("id",sus.id);load();};
  const del=async(id)=>{if(!window.confirm("¿Eliminar alumno?"))return;await sb.from("alumnos").delete().eq("id",id);load();};
  const det=al.find(a=>a.id===did);

  if(busy)return <Loader/>;
  return(
    <div>
      <PageTitle title="Alumnos" sub={`${al.length} registrados`} action={<Btn onClick={()=>{setShowF(true);setForm(ef);setErr("");}}>+ Nuevo Alumno</Btn>}/>

      {/* Filtros */}
      <div style={{display:"flex",gap:10,flexWrap:"wrap",marginBottom:20}}>
        <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Buscar alumno..." style={{flex:1,minWidth:200,background:C.surface,border:`1px solid ${C.border}`,borderRadius:6,padding:"9px 14px",color:C.white,fontSize:13,outline:"none",fontFamily:"inherit"}}/>
        {["Todas",...DISCIPLINAS].map(d=>(
          <button key={d} onClick={()=>setFd(d)} style={{background:fd===d?C.red:C.surface,color:fd===d?C.white:C.gray,border:`1px solid ${fd===d?C.red:C.border}`,borderRadius:6,padding:"8px 16px",cursor:"pointer",fontSize:11,fontWeight:700,letterSpacing:1,textTransform:"uppercase",fontFamily:"inherit"}}>{d}</button>
        ))}
      </div>

      {/* Formulario */}
      {showF&&(
        <Card accent={C.red} style={{marginBottom:20}}>
          <div style={{color:C.red,fontWeight:700,marginBottom:16,fontSize:12,letterSpacing:1,textTransform:"uppercase"}}>Nuevo Alumno</div>
          {err&&<ErrBox msg={err}/>}
          <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(170px,1fr))",gap:12,marginTop:12}}>
            <Inp label="Nombre *" value={form.nombre} onChange={e=>setForm(p=>({...p,nombre:e.target.value}))}/>
            <Inp label="Apellido *" value={form.apellido} onChange={e=>setForm(p=>({...p,apellido:e.target.value}))}/>
            <Inp label="Edad" type="number" value={form.edad} onChange={e=>setForm(p=>({...p,edad:e.target.value}))}/>
            <Inp label="Teléfono *" value={form.telefono} onChange={e=>setForm(p=>({...p,telefono:e.target.value}))}/>
            <Sel label="Horario" value={form.horario} onChange={e=>setForm(p=>({...p,horario:e.target.value}))}>{HORARIOS.map(h=><option key={h}>{h}</option>)}</Sel>
            <Sel label="Disciplina" value={form.disciplina} onChange={e=>setForm(p=>({...p,disciplina:e.target.value}))} disabled={!isAdmin&&perfil.disciplina!=="ambas"}>{(isAdmin||perfil.disciplina==="ambas"?DISCIPLINAS:[perfil.disciplina]).map(d=><option key={d}>{d}</option>)}</Sel>
            <Sel label="Plan" value={form.planTipo} onChange={e=>setForm(p=>({...p,planTipo:e.target.value}))}>{Object.entries(PLANES).map(([k,v])=><option key={k} value={k}>{v.label} — ${v.precio[form.disciplina]}</option>)}</Sel>
            <Inp label="Inicio plan" type="date" value={form.planInicio} onChange={e=>setForm(p=>({...p,planInicio:e.target.value}))}/>
            <Inp label="Email (acceso app)" type="email" value={form.email} onChange={e=>setForm(p=>({...p,email:e.target.value}))}/>
            <Inp label="Contraseña inicial" value={form.password} onChange={e=>setForm(p=>({...p,password:e.target.value}))} placeholder="Alumno123!"/>
            <Inp label="Peso kg" type="number" value={form.peso} onChange={e=>setForm(p=>({...p,peso:e.target.value}))}/>
            <Inp label="Estatura cm" type="number" value={form.estatura} onChange={e=>setForm(p=>({...p,estatura:e.target.value}))}/>
          </div>
          <div style={{display:"flex",gap:10,marginTop:16}}>
            <Btn onClick={save}>Guardar</Btn>
            <Btn outline onClick={()=>setShowF(false)}>Cancelar</Btn>
          </div>
        </Card>
      )}

      {/* Detalle */}
      {det&&(
        <Card accent={C.white} style={{marginBottom:20}}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:16}}>
            <div style={{color:C.white,fontWeight:900,fontSize:16}}>{det.nombre} {det.apellido}</div>
            <button onClick={()=>setDid(null)} style={{background:"none",border:"none",color:C.gray,cursor:"pointer",fontSize:20}}>✕</button>
          </div>
          <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(140px,1fr))",gap:10,marginBottom:16}}>
            {[["Edad",det.edad?`${det.edad} años`:"—"],["Teléfono",det.telefono||"—"],["Horario",det.horario||"—"],["Disciplina",det.disciplina],["Plan",PLANES[det.suscripciones?.[0]?.tipo]?.label||"—"],["Inicio",det.suscripciones?.[0]?.inicio||"—"],["Peso",det.peso?`${det.peso} kg`:"—"],["Estatura",det.estatura?`${det.estatura} cm`:"—"]].map(([l,v])=>(
              <div key={l} style={{background:C.surface2,borderRadius:6,padding:"10px 12px"}}>
                <div style={{color:C.gray,fontSize:10,letterSpacing:1,textTransform:"uppercase",marginBottom:4}}>{l}</div>
                <div style={{color:C.white,fontWeight:600,fontSize:13}}>{v}</div>
              </div>
            ))}
          </div>
          <div style={{color:C.gray,fontSize:10,letterSpacing:1,textTransform:"uppercase",marginBottom:10}}>Actualizar datos físicos</div>
          <div style={{display:"flex",gap:10,flexWrap:"wrap",alignItems:"flex-end"}}>
            <div style={{flex:1,minWidth:120}}><Inp label="Peso (kg)" type="number" value={exF.peso} onChange={e=>setExF(p=>({...p,peso:e.target.value}))}/></div>
            <div style={{flex:1,minWidth:120}}><Inp label="Estatura (cm)" type="number" value={exF.estatura} onChange={e=>setExF(p=>({...p,estatura:e.target.value}))}/></div>
            <Btn onClick={()=>saveEx(det.id)}>Guardar</Btn>
          </div>
          {isAdmin&&(
            <div style={{marginTop:16,paddingTop:16,borderTop:`1px solid ${C.border}`,display:"flex",gap:10}}>
              <Btn color={C.success} small onClick={()=>renew(det)}>↺ Renovar</Btn>
              <Btn color={C.red} small outline onClick={()=>{del(det.id);setDid(null);}}>✕ Eliminar</Btn>
            </div>
          )}
        </Card>
      )}

      {/* Lista */}
      <div style={{display:"flex",flexDirection:"column",gap:2}}>
        {filt.map(a=>{
          const sus=a.suscripciones?.[0];const plan=sus?PLANES[sus.tipo]:null;
          const vto=sus?addDays(sus.inicio,plan.dias):null;const dl=vto?dLeft(vto):null;
          const dc=dcColor(a.disciplina);const sinS=sus?.tipo==="tarjeta"&&sus.sesiones_restantes<=0;
          const vc=!dl||dl<=0?C.red:dl<=7?C.warning:C.success;
          return(
            <div key={a.id} style={{background:C.surface,border:`1px solid ${C.border}`,borderRadius:8,padding:"14px 18px",display:"flex",alignItems:"center",gap:14,flexWrap:"wrap",cursor:"pointer",transition:"border-color .15s"}}
              onMouseEnter={e=>e.currentTarget.style.borderColor=C.red}
              onMouseLeave={e=>e.currentTarget.style.borderColor=C.border}
            >
              <div style={{width:40,height:40,borderRadius:6,background:C.red,display:"flex",alignItems:"center",justifyContent:"center",fontWeight:900,color:C.white,fontSize:14,flexShrink:0}}>{a.nombre[0]}{a.apellido[0]}</div>
              <div style={{flex:1,minWidth:130}}>
                <div style={{color:C.white,fontWeight:700,fontSize:14}}>{a.apellido}, {a.nombre}</div>
                <div style={{color:C.gray,fontSize:12,marginTop:2}}>{a.edad?`${a.edad}a · `:""}📞 {a.telefono} · {a.horario}</div>
              </div>
              <div style={{display:"flex",gap:6,flexWrap:"wrap",alignItems:"center"}}>
                <Pill text={a.disciplina} color={dc}/>
                {plan&&<Pill text={plan.label} color={C.gray}/>}
                {sus?.tipo==="tarjeta"
                  ?<Pill text={`${sus.sesiones_restantes} ses.`} color={sinS?C.red:C.success}/>
                  :dl!==null&&<Pill text={dl<=0?"Vencido":`${dl}d`} color={vc}/>}
              </div>
              <Btn small outline onClick={()=>{setDid(a.id);setExF({peso:a.peso||"",estatura:a.estatura||""});}}>Ver</Btn>
            </div>
          );
        })}
        {filt.length===0&&<div style={{color:C.gray,textAlign:"center",padding:60,fontSize:13,letterSpacing:1}}>SIN ALUMNOS REGISTRADOS</div>}
      </div>
    </div>
  );
}

// ASISTENCIA
function Asistencia({perfil}){
  const [fecha,setFecha]=useState(hoy());const [busca,setBusca]=useState("");
  const [al,setAl]=useState([]);const [da,setDa]=useState([]);const [busy,setBusy]=useState(true);

  const load=useCallback(async()=>{
    setBusy(true);
    let q=sb.from("alumnos").select("*,suscripciones(*)").order("apellido");
    if(perfil.rol==="instructor"&&perfil.disciplina!=="ambas")q=q.eq("disciplina",perfil.disciplina);
    const{data:a}=await q;setAl(a||[]);
    const{data:d}=await sb.from("asistencias").select("*").eq("fecha",fecha);setDa(d||[]);
    setBusy(false);
  },[fecha,perfil]);
  useEffect(()=>{load();},[load]);

  const filt=al.filter(a=>`${a.nombre} ${a.apellido}`.toLowerCase().includes(busca.toLowerCase())&&a.suscripciones?.[0]?.activa);

  const mark=async(a)=>{
    if(da.find(x=>x.alumno_id===a.id))return;
    const sus=a.suscripciones?.[0];
    if(sus?.tipo==="tarjeta"&&sus.sesiones_restantes<=0)return;
    if(sus?.tipo==="tarjeta")await sb.from("suscripciones").update({sesiones_restantes:sus.sesiones_restantes-1}).eq("id",sus.id);
    const hora=new Date().toTimeString().slice(0,5);
    await sb.from("asistencias").insert({alumno_id:a.id,fecha,hora,registrado_por:perfil.id});
    load();
  };
  const rem=async(id)=>{await sb.from("asistencias").delete().eq("id",id);load();};

  if(busy)return <Loader/>;
  return(
    <div>
      <PageTitle title="Asistencia"
        action={
          <div style={{display:"flex",gap:10,alignItems:"center"}}>
            <input type="date" value={fecha} onChange={e=>setFecha(e.target.value)} style={{background:C.surface,border:`1px solid ${C.border}`,borderRadius:6,padding:"8px 12px",color:C.white,fontSize:13,outline:"none",fontFamily:"inherit"}}/>
            <div style={{background:`${C.success}18`,border:`1px solid ${C.success}44`,borderRadius:6,padding:"8px 16px",color:C.success,fontWeight:700,fontSize:13}}>{da.length} presentes</div>
          </div>
        }
      />
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:20}}>
        <Card>
          <div style={{color:C.white,fontWeight:700,marginBottom:12,fontSize:12,letterSpacing:1,textTransform:"uppercase"}}>Pasar Lista</div>
          <input value={busca} onChange={e=>setBusca(e.target.value)} placeholder="Buscar alumno..." style={{width:"100%",background:C.surface2,border:`1px solid ${C.border}`,borderRadius:6,padding:"9px 12px",color:C.white,fontSize:13,outline:"none",marginBottom:10,boxSizing:"border-box",fontFamily:"inherit"}}/>
          <div style={{display:"flex",flexDirection:"column",gap:4,maxHeight:480,overflowY:"auto"}}>
            {filt.map(a=>{
              const p=da.find(x=>x.alumno_id===a.id);
              const sus=a.suscripciones?.[0];const sinS=sus?.tipo==="tarjeta"&&sus.sesiones_restantes<=0;
              return(
                <div key={a.id} style={{display:"flex",alignItems:"center",gap:10,padding:"10px 12px",background:p?`${C.success}11`:C.surface2,border:`1px solid ${p?C.success:C.border}`,borderRadius:6}}>
                  <div style={{flex:1}}>
                    <div style={{color:C.white,fontSize:13,fontWeight:600}}>{a.apellido}, {a.nombre}</div>
                    <div style={{color:C.gray,fontSize:11}}>{a.horario} · {a.disciplina}{sus?.tipo==="tarjeta"?` · ${sus.sesiones_restantes} ses.`:""}</div>
                  </div>
                  <button onClick={()=>mark(a)} disabled={!!p||sinS}
                    style={{background:p?C.success:sinS?C.grayDark:C.red,color:C.white,border:"none",borderRadius:6,padding:"6px 14px",cursor:p||sinS?"default":"pointer",fontSize:11,fontWeight:700,letterSpacing:1,textTransform:"uppercase",opacity:sinS&&!p?.5:1,fontFamily:"inherit"}}>
                    {p?"✓":sinS?"Sin ses.":"Marcar"}
                  </button>
                </div>
              );
            })}
          </div>
        </Card>
        <Card accent={C.success}>
          <div style={{color:C.white,fontWeight:700,marginBottom:12,fontSize:12,letterSpacing:1,textTransform:"uppercase"}}>Presentes — {fecha}</div>
          {da.length===0
            ?<div style={{color:C.gray,fontSize:13}}>Sin registros</div>
            :da.map(a=>{
              const x=al.find(y=>y.id===a.alumno_id);
              return x?(
                <div key={a.id} style={{display:"flex",alignItems:"center",gap:10,padding:"10px 0",borderBottom:`1px solid ${C.border}`}}>
                  <div style={{flex:1}}>
                    <div style={{color:C.white,fontSize:13,fontWeight:600}}>{x.apellido}, {x.nombre}</div>
                    <div style={{color:C.success,fontSize:11}}>{a.hora} · {x.disciplina}</div>
                  </div>
                  <button onClick={()=>rem(a.id)} style={{background:"none",border:`1px solid ${C.red}44`,color:C.red,borderRadius:4,padding:"3px 8px",cursor:"pointer",fontSize:11,fontFamily:"inherit"}}>✕</button>
                </div>
              ):null;
            })}
        </Card>
      </div>
    </div>
  );
}

// RUTINAS
function Rutinas({perfil}){
  const isAdmin=perfil.rol==="admin";
  const [rut,setRut]=useState([]);const [al,setAl]=useState([]);const [busy,setBusy]=useState(true);
  const [showF,setShowF]=useState(false);const [open,setOpen]=useState(null);
  const ef={nombre:"",disciplina:perfil.disciplina||DISCIPLINAS[0],descripcion:"",ejercicios:""};const [form,setForm]=useState(ef);

  const load=useCallback(async()=>{
    setBusy(true);
    let qr=sb.from("rutinas").select("*,rutinas_alumnos(alumno_id)").order("nombre");
    if(perfil.rol==="instructor"&&perfil.disciplina!=="ambas")qr=qr.eq("disciplina",perfil.disciplina);
    const{data:r}=await qr;
    let qa=sb.from("alumnos").select("id,nombre,apellido,disciplina");
    if(perfil.rol==="instructor"&&perfil.disciplina!=="ambas")qa=qa.eq("disciplina",perfil.disciplina);
    const{data:a}=await qa;
    setRut(r||[]);setAl(a||[]);setBusy(false);
  },[perfil]);
  useEffect(()=>{load();},[load]);

  const save=async()=>{if(!form.nombre)return;await sb.from("rutinas").insert({nombre:form.nombre,disciplina:form.disciplina,descripcion:form.descripcion,ejercicios:form.ejercicios.split("\n").filter(Boolean),creado_por:perfil.id});setForm(ef);setShowF(false);load();};
  const tog=async(rId,aId,has)=>{if(has)await sb.from("rutinas_alumnos").delete().eq("rutina_id",rId).eq("alumno_id",aId);else await sb.from("rutinas_alumnos").insert({rutina_id:rId,alumno_id:aId});load();};
  const del=async(id)=>{if(isAdmin){await sb.from("rutinas").delete().eq("id",id);load();}};

  if(busy)return <Loader/>;
  return(
    <div>
      <PageTitle title="Rutinas" sub={`${rut.length} rutinas creadas`} action={<Btn onClick={()=>{setShowF(true);setForm(ef);}}>+ Nueva Rutina</Btn>}/>
      {showF&&(
        <Card accent={C.red} style={{marginBottom:20}}>
          <div style={{color:C.red,fontWeight:700,marginBottom:14,fontSize:12,letterSpacing:1,textTransform:"uppercase"}}>Nueva Rutina</div>
          <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(180px,1fr))",gap:12}}>
            <Inp label="Nombre" value={form.nombre} onChange={e=>setForm(p=>({...p,nombre:e.target.value}))}/>
            <Sel label="Disciplina" value={form.disciplina} onChange={e=>setForm(p=>({...p,disciplina:e.target.value}))} disabled={!isAdmin&&perfil.disciplina!=="ambas"}>{(isAdmin||perfil.disciplina==="ambas"?DISCIPLINAS:[perfil.disciplina]).map(d=><option key={d}>{d}</option>)}</Sel>
          </div>
          <div style={{marginTop:12}}><label style={{color:C.gray,fontSize:11,display:"block",marginBottom:4,letterSpacing:1,textTransform:"uppercase"}}>Descripción</label><textarea value={form.descripcion} onChange={e=>setForm(p=>({...p,descripcion:e.target.value}))} rows={2} style={{width:"100%",background:C.surface2,border:`1px solid ${C.border}`,borderRadius:6,padding:"10px 12px",color:C.white,fontSize:13,outline:"none",resize:"vertical",boxSizing:"border-box",fontFamily:"inherit"}}/></div>
          <div style={{marginTop:12}}><label style={{color:C.gray,fontSize:11,display:"block",marginBottom:4,letterSpacing:1,textTransform:"uppercase"}}>Ejercicios (uno por línea)</label><textarea value={form.ejercicios} onChange={e=>setForm(p=>({...p,ejercicios:e.target.value}))} rows={5} placeholder={"Sentadilla 4x8\nPress banca 3x10"} style={{width:"100%",background:C.surface2,border:`1px solid ${C.border}`,borderRadius:6,padding:"10px 12px",color:C.white,fontSize:13,outline:"none",resize:"vertical",boxSizing:"border-box",fontFamily:"inherit"}}/></div>
          <div style={{display:"flex",gap:10,marginTop:14}}><Btn onClick={save}>Guardar</Btn><Btn outline onClick={()=>setShowF(false)}>Cancelar</Btn></div>
        </Card>
      )}
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(320px,1fr))",gap:14}}>
        {rut.map(r=>{
          const dc=dcColor(r.disciplina);const isO=open===r.id;
          const asig=r.rutinas_alumnos?.map(x=>x.alumno_id)||[];
          const alD=al.filter(a=>a.disciplina===r.disciplina);
          return(
            <div key={r.id} style={{background:C.surface,border:`1px solid ${isO?C.red:C.border}`,borderRadius:8,padding:20,transition:"border-color .15s"}}>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start"}}>
                <div>
                  <div style={{color:C.white,fontWeight:700,fontSize:15}}>{r.nombre}</div>
                  <div style={{display:"flex",gap:6,marginTop:8,flexWrap:"wrap"}}>
                    <Pill text={r.disciplina} color={dc}/>
                    <Pill text={`${r.ejercicios?.length||0} ejercicios`} color={C.gray}/>
                    <Pill text={`${asig.length} asignados`} color={C.success}/>
                  </div>
                </div>
                <div style={{display:"flex",gap:6}}>
                  <button onClick={()=>setOpen(isO?null:r.id)} style={{background:C.surface2,border:`1px solid ${C.border}`,color:C.gray,borderRadius:6,padding:"5px 10px",cursor:"pointer",fontSize:12,fontFamily:"inherit"}}>{isO?"▲":"▼"}</button>
                  {isAdmin&&<button onClick={()=>del(r.id)} style={{background:`${C.red}11`,border:`1px solid ${C.red}33`,color:C.red,borderRadius:6,padding:"5px 10px",cursor:"pointer",fontSize:12,fontFamily:"inherit"}}>✕</button>}
                </div>
              </div>
              {r.descripcion&&<p style={{color:C.gray,fontSize:12,margin:"10px 0 0",lineHeight:1.5}}>{r.descripcion}</p>}
              {isO&&(
                <div style={{marginTop:16,borderTop:`1px solid ${C.border}`,paddingTop:16}}>
                  <div style={{color:C.gray,fontSize:10,letterSpacing:1,textTransform:"uppercase",marginBottom:8}}>Ejercicios</div>
                  {r.ejercicios?.map((e,i)=><div key={i} style={{color:C.white,fontSize:12,padding:"6px 10px",background:C.surface2,borderRadius:4,marginBottom:4,borderLeft:`2px solid ${C.red}`}}>{i+1}. {e}</div>)}
                  <div style={{color:C.gray,fontSize:10,letterSpacing:1,textTransform:"uppercase",margin:"14px 0 8px"}}>Asignar Alumnos</div>
                  {alD.length===0?<div style={{color:C.grayDark,fontSize:12}}>Sin alumnos en esta disciplina</div>
                    :alD.map(a=>(
                      <label key={a.id} style={{display:"flex",alignItems:"center",gap:8,padding:"6px 0",cursor:"pointer"}}>
                        <input type="checkbox" checked={asig.includes(a.id)} onChange={()=>tog(r.id,a.id,asig.includes(a.id))} style={{accentColor:C.red}}/>
                        <span style={{color:C.white,fontSize:13}}>{a.apellido}, {a.nombre}</span>
                      </label>
                    ))}
                </div>
              )}
            </div>
          );
        })}
        {rut.length===0&&<div style={{color:C.gray,padding:40,fontSize:13,letterSpacing:1,textTransform:"uppercase"}}>Sin rutinas creadas</div>}
      </div>
    </div>
  );
}

// NUTRICION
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
    let qa=sb.from("alumnos").select("id,nombre,apellido,disciplina");
    if(perfil.rol==="instructor"&&perfil.disciplina!=="ambas")qa=qa.eq("disciplina",perfil.disciplina);
    const{data:a}=await qa;
    setPl(n||[]);setAl(a||[]);setBusy(false);
  },[perfil]);
  useEffect(()=>{load();},[load]);

  const save=async()=>{if(!form.nombre)return;await sb.from("nutricion").insert({nombre:form.nombre,disciplina:form.disciplina,calorias:+form.calorias||null,comidas:form.comidas.split("\n").filter(Boolean),tips:form.tips,creado_por:perfil.id});setForm(ef);setShowF(false);load();};
  const tog=async(nId,aId,has)=>{if(has)await sb.from("nutricion_alumnos").delete().eq("nutricion_id",nId).eq("alumno_id",aId);else await sb.from("nutricion_alumnos").insert({nutricion_id:nId,alumno_id:aId});load();};
  const del=async(id)=>{if(isAdmin){await sb.from("nutricion").delete().eq("id",id);load();}};

  if(busy)return <Loader/>;
  return(
    <div>
      <PageTitle title="Nutrición" sub={`${pl.length} planes creados`} action={<Btn color={C.success} onClick={()=>{setShowF(true);setForm(ef);}}>+ Nueva Guía</Btn>}/>
      {showF&&(
        <Card accent={C.success} style={{marginBottom:20}}>
          <div style={{color:C.success,fontWeight:700,marginBottom:14,fontSize:12,letterSpacing:1,textTransform:"uppercase"}}>Nueva Guía</div>
          <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(180px,1fr))",gap:12}}>
            <Inp label="Nombre" value={form.nombre} onChange={e=>setForm(p=>({...p,nombre:e.target.value}))}/>
            <Sel label="Disciplina" value={form.disciplina} onChange={e=>setForm(p=>({...p,disciplina:e.target.value}))} disabled={!isAdmin&&perfil.disciplina!=="ambas"}>{(isAdmin||perfil.disciplina==="ambas"?DISCIPLINAS:[perfil.disciplina]).map(d=><option key={d}>{d}</option>)}</Sel>
            <Inp label="Calorías/día" type="number" value={form.calorias} onChange={e=>setForm(p=>({...p,calorias:e.target.value}))}/>
          </div>
          <div style={{marginTop:12}}><label style={{color:C.gray,fontSize:11,display:"block",marginBottom:4,letterSpacing:1,textTransform:"uppercase"}}>Comidas (una por línea)</label><textarea value={form.comidas} onChange={e=>setForm(p=>({...p,comidas:e.target.value}))} rows={5} placeholder={"Desayuno: ...\nAlmuerzo: ..."} style={{width:"100%",background:C.surface2,border:`1px solid ${C.border}`,borderRadius:6,padding:"10px 12px",color:C.white,fontSize:13,outline:"none",resize:"vertical",boxSizing:"border-box",fontFamily:"inherit"}}/></div>
          <div style={{marginTop:12}}><label style={{color:C.gray,fontSize:11,display:"block",marginBottom:4,letterSpacing:1,textTransform:"uppercase"}}>Consejos</label><textarea value={form.tips} onChange={e=>setForm(p=>({...p,tips:e.target.value}))} rows={2} style={{width:"100%",background:C.surface2,border:`1px solid ${C.border}`,borderRadius:6,padding:"10px 12px",color:C.white,fontSize:13,outline:"none",resize:"vertical",boxSizing:"border-box",fontFamily:"inherit"}}/></div>
          <div style={{display:"flex",gap:10,marginTop:14}}><Btn color={C.success} onClick={save}>Guardar</Btn><Btn outline color={C.success} onClick={()=>setShowF(false)}>Cancelar</Btn></div>
        </Card>
      )}
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(320px,1fr))",gap:14}}>
        {pl.map(n=>{
          const dc=dcColor(n.disciplina);const isO=open===n.id;
          const asig=n.nutricion_alumnos?.map(x=>x.alumno_id)||[];
          const alD=al.filter(a=>a.disciplina===n.disciplina);
          return(
            <div key={n.id} style={{background:C.surface,border:`1px solid ${isO?C.success:C.border}`,borderRadius:8,padding:20}}>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start"}}>
                <div>
                  <div style={{color:C.white,fontWeight:700,fontSize:15}}>🥗 {n.nombre}</div>
                  <div style={{display:"flex",gap:6,marginTop:8,flexWrap:"wrap"}}>
                    <Pill text={n.disciplina} color={dc}/>
                    {n.calorias&&<Pill text={`${n.calorias} kcal`} color={C.warning}/>}
                    <Pill text={`${asig.length} asignados`} color={C.success}/>
                  </div>
                </div>
                <div style={{display:"flex",gap:6}}>
                  <button onClick={()=>setOpen(isO?null:n.id)} style={{background:C.surface2,border:`1px solid ${C.border}`,color:C.gray,borderRadius:6,padding:"5px 10px",cursor:"pointer",fontSize:12,fontFamily:"inherit"}}>{isO?"▲":"▼"}</button>
                  {isAdmin&&<button onClick={()=>del(n.id)} style={{background:`${C.red}11`,border:`1px solid ${C.red}33`,color:C.red,borderRadius:6,padding:"5px 10px",cursor:"pointer",fontSize:12,fontFamily:"inherit"}}>✕</button>}
                </div>
              </div>
              {isO&&(
                <div style={{marginTop:16,borderTop:`1px solid ${C.border}`,paddingTop:16}}>
                  {n.comidas?.map((c,i)=><div key={i} style={{color:C.white,fontSize:12,padding:"6px 10px",background:C.surface2,borderRadius:4,marginBottom:4,borderLeft:`2px solid ${C.success}`}}>{c}</div>)}
                  {n.tips&&<div style={{padding:"10px 12px",background:`${C.success}11`,borderRadius:6,color:C.success,fontSize:12,marginTop:8}}>💡 {n.tips}</div>}
                  <div style={{color:C.gray,fontSize:10,letterSpacing:1,textTransform:"uppercase",margin:"14px 0 8px"}}>Asignar Alumnos</div>
                  {alD.length===0?<div style={{color:C.grayDark,fontSize:12}}>Sin alumnos</div>
                    :alD.map(a=>(
                      <label key={a.id} style={{display:"flex",alignItems:"center",gap:8,padding:"6px 0",cursor:"pointer"}}>
                        <input type="checkbox" checked={asig.includes(a.id)} onChange={()=>tog(n.id,a.id,asig.includes(a.id))} style={{accentColor:C.success}}/>
                        <span style={{color:C.white,fontSize:13}}>{a.apellido}, {a.nombre}</span>
                      </label>
                    ))}
                </div>
              )}
            </div>
          );
        })}
        {pl.length===0&&<div style={{color:C.gray,padding:40,fontSize:13,letterSpacing:1,textTransform:"uppercase"}}>Sin guías creadas</div>}
      </div>
    </div>
  );
}

// PAGOS
function Pagos(){
  const [al,setAl]=useState([]);const [busy,setBusy]=useState(true);
  const load=async()=>{setBusy(true);const{data}=await sb.from("alumnos").select("*,suscripciones(*)").order("apellido");setAl(data||[]);setBusy(false);};
  useEffect(()=>{load();},[]);
  const renew=async(a)=>{const sus=a.suscripciones?.[0];if(!sus)return;await sb.from("suscripciones").update({inicio:hoy(),sesiones_restantes:sus.tipo==="tarjeta"?20:null,activa:true}).eq("id",sus.id);load();};
  const act=al.filter(a=>a.suscripciones?.[0]?.activa);
  const tot=act.reduce((s,a)=>{const sus=a.suscripciones?.[0];return sus?s+PLANES[sus.tipo].precio[a.disciplina]:s;},0);
  if(busy)return <Loader/>;
  return(
    <div>
      <PageTitle title="Pagos y Suscripciones"/>
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(160px,1fr))",gap:14,marginBottom:24}}>
        <StatBox icon="💰" label="Ingresos est." value={`$${tot}`} color={C.success}/>
        <StatBox icon="👥" label="Activos" value={act.length} color={C.red}/>
        <StatBox icon="🏋️" label="Strong" value={`$${act.filter(a=>a.disciplina==="Strong").reduce((s,a)=>{const sus=a.suscripciones?.[0];return sus?s+PLANES[sus.tipo].precio.Strong:s;},0)}`} color={C.red}/>
        <StatBox icon="🤸" label="Calistenia" value={`$${act.filter(a=>a.disciplina==="Calistenia").reduce((s,a)=>{const sus=a.suscripciones?.[0];return sus?s+PLANES[sus.tipo].precio.Calistenia:s;},0)}`} color={C.white}/>
      </div>
      <Card>
        <div style={{color:C.white,fontWeight:700,marginBottom:16,fontSize:12,letterSpacing:1,textTransform:"uppercase"}}>Detalle por Alumno</div>
        {al.map(a=>{
          const sus=a.suscripciones?.[0];const plan=sus?PLANES[sus.tipo]:null;
          const vto=sus?addDays(sus.inicio,plan.dias):null;const dl=vto?dLeft(vto):null;
          const sinS=sus?.tipo==="tarjeta"&&sus.sesiones_restantes<=0;
          const venc=dl!==null&&(dl<=0||sinS);const dc=dcColor(a.disciplina);
          return(
            <div key={a.id} style={{display:"flex",alignItems:"center",gap:12,padding:"12px 0",borderBottom:`1px solid ${C.border}`,flexWrap:"wrap"}}>
              <div style={{width:36,height:36,borderRadius:6,background:C.red,display:"flex",alignItems:"center",justifyContent:"center",fontWeight:900,color:C.white,fontSize:12,flexShrink:0}}>{a.nombre[0]}{a.apellido[0]}</div>
              <div style={{flex:1,minWidth:130}}>
                <div style={{color:C.white,fontWeight:600,fontSize:13}}>{a.apellido}, {a.nombre}</div>
                <div style={{color:C.gray,fontSize:11}}>{a.disciplina} · {plan?.label} · {sus?.inicio}</div>
              </div>
              {plan&&<Pill text={`$${plan.precio[a.disciplina]}`} color={C.success}/>}
              {sus?.tipo==="tarjeta"
                ?<Pill text={`${sus.sesiones_restantes} ses.`} color={sinS?C.red:C.white}/>
                :dl!==null&&<Pill text={venc?"Vencido":`${dl}d`} color={venc?C.red:dl<=7?C.warning:C.success}/>}
              {(venc||dl<=7)&&<Btn small color={C.success} onClick={()=>renew(a)}>↺ Renovar</Btn>}
            </div>
          );
        })}
      </Card>
    </div>
  );
}

// USUARIOS
function Usuarios(){
  const [per,setPer]=useState([]);const [busy,setBusy]=useState(true);
  const [showF,setShowF]=useState(false);const [err,setErr]=useState("");
  const ef={nombre:"",apellido:"",email:"",password:"",rol:"instructor",disciplina:DISCIPLINAS[0]};const [form,setForm]=useState(ef);
  const load=async()=>{setBusy(true);const{data}=await sb.from("perfiles").select("*").order("nombre");setPer(data||[]);setBusy(false);};
  useEffect(()=>{load();},[]);
  const save=async()=>{
    if(!form.nombre||!form.email||!form.password){setErr("Completá todos los campos");return;}setErr("");
    const{error}=await sb.auth.signUp({email:form.email,password:form.password,options:{data:{nombre:form.nombre,apellido:form.apellido,rol:form.rol,disciplina:form.rol==="instructor"?form.disciplina:null}}});
    if(error){setErr(error.message);return;}
    setForm(ef);setShowF(false);setTimeout(load,1500);
  };
  if(busy)return <Loader/>;
  return(
    <div>
      <PageTitle title="Usuarios del Sistema" action={<Btn color={C.red} onClick={()=>{setShowF(true);setForm(ef);setErr("");}}>+ Nuevo Usuario</Btn>}/>
      {showF&&(
        <Card accent={C.red} style={{marginBottom:20}}>
          <div style={{color:C.red,fontWeight:700,marginBottom:14,fontSize:12,letterSpacing:1,textTransform:"uppercase"}}>Nuevo Usuario</div>
          {err&&<ErrBox msg={err}/>}
          <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(180px,1fr))",gap:12,marginTop:12}}>
            <Inp label="Nombre" value={form.nombre} onChange={e=>setForm(p=>({...p,nombre:e.target.value}))}/>
            <Inp label="Apellido" value={form.apellido} onChange={e=>setForm(p=>({...p,apellido:e.target.value}))}/>
            <Inp label="Email" type="email" value={form.email} onChange={e=>setForm(p=>({...p,email:e.target.value}))}/>
            <Inp label="Contraseña" type="password" value={form.password} onChange={e=>setForm(p=>({...p,password:e.target.value}))}/>
            <Sel label="Rol" value={form.rol} onChange={e=>setForm(p=>({...p,rol:e.target.value}))}><option value="instructor">Instructor</option><option value="admin">Administrador</option></Sel>
            {form.rol==="instructor"&&<Sel label="Disciplina" value={form.disciplina} onChange={e=>setForm(p=>({...p,disciplina:e.target.value}))}>{DISCIPLINAS.map(d=><option key={d}>{d}</option>)}<option value="ambas">Ambas</option></Sel>}
          </div>
          <div style={{display:"flex",gap:10,marginTop:14}}><Btn color={C.red} onClick={save}>Crear Usuario</Btn><Btn outline onClick={()=>setShowF(false)}>Cancelar</Btn></div>
        </Card>
      )}
      <div style={{display:"flex",flexDirection:"column",gap:2}}>
        {per.map(u=>(
          <div key={u.id} style={{background:C.surface,border:`1px solid ${C.border}`,borderRadius:8,padding:"14px 18px",display:"flex",alignItems:"center",gap:14}}>
            <div style={{width:40,height:40,borderRadius:6,background:u.rol==="admin"?C.red:C.surface2,border:`1px solid ${C.border}`,display:"flex",alignItems:"center",justifyContent:"center",fontWeight:900,color:C.white,fontSize:14,flexShrink:0}}>{u.nombre?.[0]}</div>
            <div style={{flex:1}}>
              <div style={{color:C.white,fontWeight:700,fontSize:14}}>{u.nombre} {u.apellido}</div>
              <div style={{color:C.gray,fontSize:12}}>{u.email}</div>
            </div>
            <div style={{display:"flex",gap:6}}>
              <Pill text={u.rol} color={rColor(u.rol)}/>
              {u.disciplina&&<Pill text={u.disciplina} color={dcColor(u.disciplina)}/>}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// VISTAS ALUMNO
function MiPerfil({perfil}){
  const [a,setA]=useState(null);const [busy,setBusy]=useState(true);
  useEffect(()=>{sb.from("alumnos").select("*,suscripciones(*)").eq("user_id",perfil.id).single().then(({data})=>{setA(data);setBusy(false);});},[perfil]);
  if(busy)return <Loader/>;
  if(!a)return <div style={{color:C.gray,padding:60,textAlign:"center",fontSize:13,letterSpacing:1}}>PERFIL NO ENCONTRADO — CONTACTÁ AL ADMINISTRADOR</div>;
  const sus=a.suscripciones?.[0];const plan=sus?PLANES[sus.tipo]:null;const vto=sus?addDays(sus.inicio,plan.dias):null;const dl=vto?dLeft(vto):null;const dc=dcColor(a.disciplina);
  return(
    <div>
      <PageTitle title="Mi Perfil"/>
      <div style={{background:C.surface,border:`1px solid ${C.border}`,borderRadius:8,padding:24,marginBottom:20,display:"flex",alignItems:"center",gap:20,flexWrap:"wrap",borderLeft:`4px solid ${C.red}`}}>
        <div style={{width:64,height:64,borderRadius:8,background:C.red,display:"flex",alignItems:"center",justifyContent:"center",fontWeight:900,color:C.white,fontSize:24}}>{a.nombre[0]}{a.apellido[0]}</div>
        <div>
          <div style={{color:C.white,fontSize:24,fontWeight:900,letterSpacing:-0.5}}>{a.nombre} {a.apellido}</div>
          <div style={{display:"flex",gap:8,marginTop:8}}><Pill text={a.disciplina} color={dc}/><Pill text={a.horario} color={C.gray}/></div>
        </div>
      </div>
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(150px,1fr))",gap:14}}>
        <StatBox icon="🎂" label="Edad" value={a.edad?`${a.edad}a`:"—"} color={C.white}/>
        <StatBox icon="⚖️" label="Peso" value={a.peso?`${a.peso}kg`:"—"} color={C.success}/>
        <StatBox icon="📏" label="Estatura" value={a.estatura?`${a.estatura}cm`:"—"} color={C.white}/>
        <StatBox icon="📋" label="Plan" value={plan?.label||"—"} color={C.red}/>
        {sus?.tipo==="tarjeta"
          ?<StatBox icon="🎴" label="Sesiones" value={sus.sesiones_restantes} color={sus.sesiones_restantes<=3?C.red:C.success} sub="restantes"/>
          :<StatBox icon="📅" label="Días rest." value={dl!==null?dl:"—"} color={dl<=0?C.red:dl<=7?C.warning:C.success}/>}
      </div>
    </div>
  );
}

function MiRutina({perfil}){
  const [rut,setRut]=useState([]);const [busy,setBusy]=useState(true);
  useEffect(()=>{(async()=>{const{data:a}=await sb.from("alumnos").select("id").eq("user_id",perfil.id).single();if(!a){setBusy(false);return;}const{data}=await sb.from("rutinas").select("*,rutinas_alumnos!inner(alumno_id)").eq("rutinas_alumnos.alumno_id",a.id);setRut(data||[]);setBusy(false);})();},[perfil]);
  if(busy)return <Loader/>;
  return(
    <div>
      <PageTitle title="Mi Rutina"/>
      {rut.length===0
        ?<Card><div style={{color:C.gray,textAlign:"center",padding:40,fontSize:13,letterSpacing:1}}>SIN RUTINAS ASIGNADAS AÚN</div></Card>
        :rut.map(r=>(
          <Card key={r.id} accent={C.red} style={{marginBottom:16}}>
            <div style={{color:C.white,fontWeight:900,fontSize:18,marginBottom:8}}>{r.nombre}</div>
            <Pill text={r.disciplina} color={dcColor(r.disciplina)}/>
            {r.descripcion&&<p style={{color:C.gray,fontSize:13,margin:"12px 0",lineHeight:1.6}}>{r.descripcion}</p>}
            <div style={{display:"flex",flexDirection:"column",gap:4,marginTop:14}}>
              {r.ejercicios?.map((e,i)=>(
                <div key={i} style={{color:C.white,fontSize:13,padding:"10px 14px",background:C.surface2,borderRadius:6,borderLeft:`3px solid ${C.red}`,display:"flex",gap:10}}>
                  <span style={{color:C.red,fontWeight:700,minWidth:24}}>{i+1}.</span>{e}
                </div>
              ))}
            </div>
          </Card>
        ))}
    </div>
  );
}

function MiNutricion({perfil}){
  const [pl,setPl]=useState([]);const [busy,setBusy]=useState(true);
  useEffect(()=>{(async()=>{const{data:a}=await sb.from("alumnos").select("id").eq("user_id",perfil.id).single();if(!a){setBusy(false);return;}const{data}=await sb.from("nutricion").select("*,nutricion_alumnos!inner(alumno_id)").eq("nutricion_alumnos.alumno_id",a.id);setPl(data||[]);setBusy(false);})();},[perfil]);
  if(busy)return <Loader/>;
  return(
    <div>
      <PageTitle title="Mi Nutrición"/>
      {pl.length===0
        ?<Card><div style={{color:C.gray,textAlign:"center",padding:40,fontSize:13,letterSpacing:1}}>SIN PLANES ASIGNADOS AÚN</div></Card>
        :pl.map(n=>(
          <Card key={n.id} accent={C.success} style={{marginBottom:16}}>
            <div style={{color:C.white,fontWeight:900,fontSize:18,marginBottom:8}}>🥗 {n.nombre}</div>
            <div style={{display:"flex",gap:6,marginBottom:14}}>
              <Pill text={n.disciplina} color={dcColor(n.disciplina)}/>
              {n.calorias&&<Pill text={`${n.calorias} kcal/día`} color={C.warning}/>}
            </div>
            <div style={{display:"flex",flexDirection:"column",gap:4}}>
              {n.comidas?.map((c,i)=>(
                <div key={i} style={{color:C.white,fontSize:13,padding:"10px 14px",background:C.surface2,borderRadius:6,borderLeft:`3px solid ${C.success}`}}>{c}</div>
              ))}
            </div>
            {n.tips&&<div style={{marginTop:12,padding:"12px 14px",background:`${C.success}11`,borderRadius:6,color:C.success,fontSize:13}}>💡 {n.tips}</div>}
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
      <div style={{marginBottom:20}}><StatBox icon="📅" label="Total registradas" value={as.length} color={C.success}/></div>
      <Card>
        {as.length===0
          ?<div style={{color:C.gray,textAlign:"center",padding:40,fontSize:13,letterSpacing:1}}>SIN ASISTENCIAS REGISTRADAS</div>
          :as.map(a=>(
            <div key={a.id} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"12px 0",borderBottom:`1px solid ${C.border}`}}>
              <span style={{color:C.white,fontSize:14,fontWeight:600}}>📅 {a.fecha}</span>
              <span style={{color:C.success,fontSize:14}}>🕐 {a.hora}</span>
            </div>
          ))}
      </Card>
    </div>
  );
}

// APP ROOT
export default function App(){
  const [user,setUser]=useState(null);const [perfil,setPerfil]=useState(null);
  const [view,setView]=useState("dashboard");const [init,setInit]=useState(true);

  useEffect(()=>{
    sb.auth.getSession().then(({data:{session}})=>{
      if(session){
        sb.from("perfiles").select("*").eq("id",session.user.id).single().then(({data:p})=>{
          setUser(session.user);setPerfil(p);setView(p?.rol==="alumno"?"mi-perfil":"dashboard");
        });
      }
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
      {view==="mi-perfil"       &&perfil.rol==="alumno"&&<MiPerfil perfil={perfil}/>}
      {view==="mi-rutina"       &&perfil.rol==="alumno"&&<MiRutina perfil={perfil}/>}
      {view==="mi-nutricion"    &&perfil.rol==="alumno"&&<MiNutricion perfil={perfil}/>}
      {view==="mis-asistencias" &&perfil.rol==="alumno"&&<MisAsistencias perfil={perfil}/>}
    </Layout>
  );
}

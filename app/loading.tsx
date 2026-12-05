export default function Loading() {
  return <main aria-live="polite" aria-busy="true" style={{minHeight:"55vh",display:"grid",placeItems:"center",padding:40}}>
    <div style={{textAlign:"center",color:"#aaa4b0"}}>
      <div role="status" aria-label="Chargement en cours" style={{width:34,height:34,border:"3px solid #ffffff30",borderTopColor:"#ef8ca5",borderRadius:"50%",margin:"0 auto 18px",animation:"emp-spin .8s linear infinite"}} />
      <p>Chargement de la page…</p>
      <style>{`@keyframes emp-spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  </main>;
}

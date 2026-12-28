// Depth-buffered fallback for browsers without a WebGL context.
function software(canvas) {
  const ctx = canvas.getContext('2d', { alpha: false }),
    M = new THREE.Matrix4(),
    fr = new THREE.Frustum(),
    vp = new THREE.Matrix4(),
    near = 0.07;
  let reflectX,reflectY, street, shade, glazed, clearcoat, W, H, img, pixels, zbuf, F, L, R, skyGrad, tex, tw, th;
  function setSize(w, h) {
    let s = Math.min(1, 1200 / w, 810 / h);
    W = canvas.width = Math.floor(w * s);
    H = canvas.height = Math.floor(h * s);
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
    img = ctx.createImageData(W, H);
    pixels = new Uint32Array(img.data.buffer);
    reflectX=new Uint16Array(W); reflectY=new Uint32Array(H);
    zbuf = new Float32Array(W * H);
  }
  const channel = (x) => Math.min(255, Math.round(255 * Math.sqrt(Math.max(0, x))));
  function pack(r, g, b) {
    return 0xff000000 | (b << 16) | (g << 8) | r;
  }
  // Blend packed RGB pairs for the foreground, where a texel spans several pixels.
  function mixRGB(a,b,f){
    const rb=(((a&0xff00ff)*(256-f)+(b&0xff00ff)*f)>>>8)&0xff00ff;
    return 0xff000000|rb|((((a&0xff00)*(256-f)+(b&0xff00)*f)>>>8)&0xff00);
  }
  function tri(A, B, C, color) {
    let ax = A.x,
      ay = A.y,
      bx = B.x,
      by = B.y,
      cx = C.x,
      cy = C.y;
    let x0 = Math.max(0, Math.ceil(Math.min(ax, bx, cx))),
      x1 = Math.min(W - 1, Math.floor(Math.max(ax, bx, cx))),
      y0 = Math.max(0, Math.ceil(Math.min(ay, by, cy))),
      y1 = Math.min(H - 1, Math.floor(Math.max(ay, by, cy)));
    if (x1 < x0 || y1 < y0) return;
    let area = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy);
    if (Math.abs(area) < 0.03) return;
    let da = (by - cy) / area,
      db = (cy - ay) / area,
      ea = (cx - bx) / area,
      eb = (ax - cx) / area;
    let a = da * (x0 - cx) + ea * (y0 - cy),
      b = db * (x0 - cx) + eb * (y0 - cy);
    let z0 = A.q - C.q,
      z1 = B.q - C.q,
      dz = da * z0 + db * z1;
    for (let y = y0; y <= y1; y++, a += ea, b += eb) {
      let lo = 0,
        hi = x1 - x0;
      if (da > 0) lo = Math.max(lo, Math.ceil(-a / da));
      else if (da < 0) hi = Math.min(hi, Math.floor(-a / da));
      else if (a < 0) continue;
      if (db > 0) lo = Math.max(lo, Math.ceil(-b / db));
      else if (db < 0) hi = Math.min(hi, Math.floor(-b / db));
      else if (b < 0) continue;
      if (da + db > 0) hi = Math.min(hi, Math.floor((1 - a - b) / (da + db)));
      else if (da + db < 0) lo = Math.max(lo, Math.ceil((1 - a - b) / (da + db)));
      else if (a + b > 1) continue;
      if (hi < lo) continue;
      let u = a + da * lo,
        v = b + db * lo,
        d = C.q + u * z0 + v * z1,
        idx = y * W + x0 + lo;
      for (let x = lo; x <= hi; x++, u += da, v += db, d += dz, idx++) {
        if (d <= zbuf[idx]) continue;
        if(glazed){
          const sample=panorama.pixels[(reflectY[y]+reflectX[x0+x])|0];
          const r=((color&255)*.37+(sample&255)*.48)|0, gg=((color>>8&255)*.39+(sample>>8&255)*.5)|0;
          const b=((color>>16&255)*.46+(sample>>16&255)*.51)|0;
          pixels[idx]=pack(r,gg,b);zbuf[idx]=d;
          continue;
        }
        if(shade) {
          const old=pixels[idx];
          pixels[idx]=pack((old&255)*.54,(old>>8&255)*.56,(old>>16&255)*.61);
          zbuf[idx]=d;
          continue;
        }
        zbuf[idx] = d;
        if (tex) {
          let wx = (A.u * u + B.u * v + C.u * (1 - u - v)) / d,
            wy = (A.v * u + B.v * v + C.v * (1 - u - v)) / d;
          const px=Math.min(tw-1,Math.max(0,wx*tw-.5)),py=Math.min(th-1,Math.max(0,(1-wy)*th-.5));
          const tx=px|0,ty=py|0,start=ty*tw+tx;
          let surface=tex[start];
          if(street && d>.022 && tx<tw-1 && ty<th-1){
            const u=((px-tx)*256)|0,v=((py-ty)*256)|0;
            surface=mixRGB(mixRGB(surface,tex[start+1],u),mixRGB(tex[start+tw],tex[start+tw+1],u),v);
          }
          pixels[idx]=surface;
          if(street){
            const pix=pixels[idx],r=pix&255,g=pix>>8&255,b=pix>>16&255;
            const water=b-r>58,wet=rain>.01&&Math.abs(r-b)<16&&g<123;
            if(water||wet){
              const sample=panorama.pixels[(reflectY[y]+reflectX[x0+x])|0];
              const pool=Math.max(0,Math.min(1,(g-87)*.069));
              const shine=water?.12+((r%9)*.009):rain*(.135+.14*pool);
              const m=water?.85:1-.41*rain;
              pixels[idx]=pack(r*m+(sample&255)*shine,g*m+(sample>>8&255)*shine,b*m+(sample>>16&255)*shine);
            }
          }
        } else pixels[idx] = color;
      }
    }
  }
  let pt = [{}, {}, {}],
    out = [{}, {}, {}, {}, {}];
  function polygon(c) {
    let n = 0;
    for (let j = 0; j < 3; j++) {
      let p = pt[j],
        q = pt[(j + 1) % 3];
      if (p.z >= near) {
        let r = out[n++];
        r.x = p.x;
        r.y = p.y;
        r.z = p.z;
        r.u = p.u;
        r.v = p.v;
      }
      if (p.z >= near !== q.z >= near) {
        let r = out[n++],
          f = (near - p.z) / (q.z - p.z);
        r.x = p.x + (q.x - p.x) * f;
        r.y = p.y + (q.y - p.y) * f;
        r.z = near;
        r.u = p.u + (q.u - p.u) * f;
        r.v = p.v + (q.v - p.v) * f;
      }
    }
    if (n < 3) return;
    for (let j = 0; j < n; j++) {
      let p = out[j];
      p.q = 1 / p.z;
      p.x = W * 0.5 + p.x * F * p.q;
      p.y = H * 0.5 - p.y * F * p.q;
      p.u *= p.q;
      p.v *= p.q;
    }
    tri(out[0], out[1], out[2], c);
    if (n === 4) tri(out[0], out[2], out[3], c);
  }
  function render(scene, cam) {
    scene.updateMatrixWorld();
    cam.updateMatrixWorld();
    vp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    fr.setFromProjectionMatrix(vp);
    F = H * 0.5 * cam.projectionMatrix.elements[5];
    L = (W * 0.5) / F;
    R = (H * 0.5) / F;
    zbuf.fill(0);
    let horizon = H * 0.5 + Math.tan(cam.rotation.x) * F;
    const pan=panorama;

    for(let y=0;y<H;y++)reflectY[y]=Math.floor(296+92*Math.sin((y/H-.49)*10))*pan.W;
    for(let x=0;x<W;x++){
      const u=(x-W*.5)/F;
      const theta=cam.rotation.y-Math.atan(u);
      const U=Math.floor(pan.W*(.5+theta/TAU))&(pan.W-1);
      reflectX[x]=(pan.W-U)&(pan.W-1);
      const step=pan.H/(F*1.29*Math.sqrt(1+u*u));
      const start=pan.H*(1-.18/1.29)-step*horizon;
      let limit=Math.min(H,Math.ceil(horizon+.21*F));
      for(let y=0,index=x;y<limit;y++,index+=W){
        const off=Math.max(0,Math.min(pan.H-1,(start+y*step)|0));
        const k=off*pan.W+U;
        let color=pan.pixels[k];
        if(off>=364 && off<510)color=mixRGB(color,pan.pixels[k+pan.W],Math.floor((start+y*step-off)*256));
        if(rain>.01){
          const l=(color>>8&255)*.55,r=1-rain;
          color=pack((color&255)*r+(64+l)*rain,(color>>8&255)*r+(77+l)*rain,(color>>16&255)*r+(93+l)*rain);
        }
        pixels[index]=color;
      }
      for(let y=limit;y<H;y++)pixels[y*W+x]=0xff677767;
    }
    scene.traverseVisible((obj) => {
      if (!obj.isMesh || obj === sky || !fr.intersectsObject(obj)) return;
      if (obj.userData.tile) {
        let c = obj.geometry.boundingSphere.center;
        if (obj.userData.tile > 1000000 && c.y < -6) return;
        if ((c.x - cam.position.x) ** 2 + (c.z - cam.position.z) ** 2 > obj.userData.tile) return;
      }
      let m = obj.material,
        g = obj.geometry,
        c = m.color;
      if (m === glass) return;
      street=m.userData.street;shade=obj.userData.shade;
      glazed=m.userData.finish==='glass';
      clearcoat=m.userData.finish==='paint';
      let e = M.multiplyMatrices(cam.matrixWorldInverse, obj.matrixWorld).elements,
        arr = g.attributes.position.array,
        nor = g.attributes.normal.array,
        cols = g.attributes.color?.array,
        uv = g.attributes.uv?.array,
        ids = g.index?.array,
        mat = obj.matrixWorld.elements,
        lit = !m.isMeshBasicMaterial;
      tex = null;
      if (m.map) {
        let el = m.map.image;
        if (el.height === 128 || el.painted) {
          if (!el.raw)
            el.raw = new Uint32Array(el.getContext('2d').getImageData(0, 0, el.width, el.height).data.buffer);
          tex = el.raw;
          tw = el.width;
          th = el.height;
        } else {
          c =
            obj === sea || m === sea.material
              ? { r: 0.044, g: 0.237, b: 0.32 }
              : m === asphalt || m.polygonOffset
                ? { r: 0.085, g: 0.092, b: 0.109 }
                : el && m.map.repeat.x === 58
                  ? { r: 0.172, g: 0.284, b: 0.046 }
                  : { r: 0.421, g: 0.383, b: 0.312 };
        }
      }
      let count = ids ? ids.length : arr.length / 3;
      for (let i = 0; i < count; i += 3) {
        let ix = (ids ? ids[i] : i) * 3;
        let x = arr[ix],
          y = arr[ix + 1],
          z = arr[ix + 2],
          z0 = -e[2] * x - e[6] * y - e[10] * z - e[14];
        if (
          cols &&
          (z0 < -12 || Math.abs(e[0] * x + e[4] * y + e[8] * z + e[12]) > L * z0 + 15) &&
          obj.userData.tile &&
          z0 < 340
        ) {
          let j = (ids ? ids[i + 1] : i + 1) * 3,
            k = (ids ? ids[i + 2] : i + 2) * 3;
          if (
            Math.abs(x - arr[j]) +
              Math.abs(z - arr[j + 2]) +
              Math.abs(x - arr[k]) +
              Math.abs(z - arr[k + 2]) <
            11
          )
            continue;
        }
        if (cols && obj.userData.tile) {
          let sx = e[0] * x + e[4] * y + e[8] * z + e[12],
            sy = e[1] * x + e[5] * y + e[9] * z + e[13];
          if (
            (e[0] * nor[ix] + e[4] * nor[ix + 1] + e[8] * nor[ix + 2]) * sx +
              (e[1] * nor[ix] + e[5] * nor[ix + 1] + e[9] * nor[ix + 2]) * sy -
              (e[2] * nor[ix] + e[6] * nor[ix + 1] + e[10] * nor[ix + 2]) * z0 >
            0
          )
            continue;
        }
        let outside = 31,
          d = 0;
        for (let j = 0; j < 3; j++) {
          let l = ids ? ids[i + j] : i + j,
            o = l * 3,
            p = pt[j],
            X = arr[o],
            Y = arr[o + 1],
            Z = arr[o + 2];
          p.x = e[0] * X + e[4] * Y + e[8] * Z + e[12];
          p.y = e[1] * X + e[5] * Y + e[9] * Z + e[13];
          p.z = -e[2] * X - e[6] * Y - e[10] * Z - e[14];
          d += p.z;
          p.u = tex ? uv[l * 2] : 0;
          p.v = tex ? uv[l * 2 + 1] : 0;
          outside &=
            (p.z < near ? 1 : 0) |
            (p.x < -L * p.z ? 2 : 0) |
            (p.x > L * p.z ? 4 : 0) |
            (p.y < -R * p.z ? 8 : 0) |
            (p.y > R * p.z ? 16 : 0);
        }
        if (outside) continue;
        if (d > 56 && !tex) {
          let dx = pt[1].x - pt[0].x,
            dy = pt[1].y - pt[0].y,
            du = pt[2].x - pt[0].x,
            dv = pt[2].y - pt[0].y;
          if (Math.abs(dx * dv - dy * du) * F * F < 0.355 * d * d) continue;
        }
        let nx = nor[ix],
          ny = nor[ix + 1],
          nz = nor[ix + 2],
          sx = mat[0] * nx + mat[4] * ny + mat[8] * nz,
          sy = mat[1] * nx + mat[5] * ny + mat[9] * nz,
          sz = mat[2] * nx + mat[6] * ny + mat[10] * nz;
        let norm = Math.sqrt(sx * sx + sy * sy + sz * sz) || 1;
        let f = lit
          ? 0.53 + (0.19 * sy) / norm + Math.max(0, (-0.78 * sx + 0.54 * sy + 0.35 * sz) / norm) * .969
          : 1;
        let fog = 1 - Math.exp(-d * d * (0.00000053 + rain * 0.000003)),
          q = (1 - fog) * (1 - rain * 0.15);
        let r = channel((cols ? cols[ix] : c.r) * f),
          b = channel((cols ? cols[ix + 2] : c.b) * f),
          gg = channel((cols ? cols[ix + 1] : c.g) * f);
        if(glazed||clearcoat){
          let angle=Math.abs((nx*e[2]+ny*e[6]+nz*e[10])/norm);
          const f=glazed?.44+.4*(1-angle):.048+.34*(1-angle)**3;
          const reflect=Math.max(0,sy/norm)*63+109;
          r+=f*(reflect-r);gg+=f*(reflect+23-gg);b+=f*(reflect+43-b);
        }
        polygon(pack(r * q + (241 - 45 * rain) * fog, gg * q + (221 - 34 * rain) * fog, b * q + 192 * fog));
      }
    });
    ctx.putImageData(img, 0, 0);
    if (rain > 0.04) {
      ctx.save();
      if (view === 1 && drive) {
        ctx.beginPath();
        ctx.rect(0, H * 0.16, W, H * 0.39);
        ctx.clip();
      }
      ctx.strokeStyle = 'rgba(200,218,238,' + rain * 0.57 + ')';
      ctx.beginPath();
      for (let i = 0; i < 360; i++) {
        let x = Math.random() * W,
          y = Math.random() * H;
        ctx.moveTo(x, y);
        ctx.lineTo(x + 2, y + 14);
      }
      ctx.stroke();
      ctx.restore();
    }
  }
  return { domElement: canvas, setSize, setPixelRatio() {}, shadowMap: {}, render };
}

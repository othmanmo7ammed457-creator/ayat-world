/* ==========================================================================
   مصنع النماذج والمجسمات ثلاثية الأبعاد والدمج مع شخصيات Gemini
   ========================================================================== */
(function (global) {
  'use strict';

  function getT() { return global.THREE; }

  function castAll(grp) {
    grp.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });
    return grp;
  }

  // لوحة شخصية ثلاثية الأبعاد عالية الدقة من رسوم Gemini + قاعدة ظلال متفاعلة
  function buildHeroStandee3D(imgPath, scaleH) {
    const T = getT();
    const grp = new T.Group();
    const h = scaleH || 3.0;
    const w = h * 0.56;
    const tex = global.RNScene3D.getTexture(imgPath);
    const mat = new T.MeshStandardMaterial({
      map: tex,
      transparent: true,
      alphaTest: 0.35,
      roughness: 0.55,
      side: T.DoubleSide
    });
    const plane = new T.Mesh(new T.PlaneGeometry(w, h), mat);
    plane.position.y = h * 0.5;
    plane.castShadow = true;
    grp.add(plane);

    const base = new T.Mesh(
      new T.CylinderGeometry(w * 0.55, w * 0.65, 0.22, 20),
      new T.MeshStandardMaterial({ color: 0xFBBF24, roughness: 0.35, metalness: 0.2 })
    );
    base.position.y = 0.11;
    base.receiveShadow = true;
    grp.add(base);
    return grp;
  }

  // شجرة كرتونية ثلاثية الأبعاد مبهجة
  function buildTree3D(scale) {
    const T = getT();
    const s = scale || 1;
    const grp = new T.Group();
    const trunk = new T.Mesh(
      new T.CylinderGeometry(0.18 * s, 0.28 * s, 1.3 * s, 10),
      new T.MeshStandardMaterial({ color: 0x8B5A2B, roughness: 0.9 })
    );
    trunk.position.y = 0.65 * s;
    grp.add(trunk);

    const foliageMat = new T.MeshStandardMaterial({ color: 0x22C55E, roughness: 0.75 });
    const c1 = new T.Mesh(new T.SphereGeometry(0.95 * s, 14, 12), foliageMat);
    c1.position.y = 1.65 * s;
    const c2 = new T.Mesh(new T.SphereGeometry(0.7 * s, 12, 10), new T.MeshStandardMaterial({ color: 0x4ADE80, roughness: 0.75 }));
    c2.position.set(0.35 * s, 2.2 * s, 0.2 * s);
    grp.add(c1, c2);
    return castAll(grp);
  }

  // قطار 3D مفصلي بالكامل مع عجلات وقبة ومصطدم
  function buildTrain3D() {
    const T = getT();
    const grp = new T.Group();
    const teal = new T.MeshStandardMaterial({ color: 0x0EA5A4, roughness: 0.35, metalness: 0.15 });
    const gold = new T.MeshStandardMaterial({ color: 0xF59E0B, roughness: 0.28, metalness: 0.4 });
    const dark = new T.MeshStandardMaterial({ color: 0x1E293B, roughness: 0.6 });
    const red = new T.MeshStandardMaterial({ color: 0xEF4444, roughness: 0.45 });

    const chassis = new T.Mesh(new T.BoxGeometry(2.2, 0.4, 4.6), dark);
    chassis.position.y = 0.65;
    grp.add(chassis);

    const boiler = new T.Mesh(new T.CylinderGeometry(0.78, 0.78, 2.6, 18), teal);
    boiler.rotation.x = Math.PI / 2;
    boiler.position.set(0, 1.45, 0.55);
    grp.add(boiler);

    const nose = new T.Mesh(new T.CylinderGeometry(0.72, 0.72, 0.25, 18), gold);
    nose.rotation.x = Math.PI / 2;
    nose.position.set(0, 1.45, 1.92);
    grp.add(nose);

    const cab = new T.Mesh(new T.BoxGeometry(1.9, 1.9, 1.5), teal);
    cab.position.set(0, 1.75, -1.35);
    grp.add(cab);

    const roof = new T.Mesh(new T.BoxGeometry(2.15, 0.22, 1.75), gold);
    roof.position.set(0, 2.75, -1.35);
    grp.add(roof);

    const stack = new T.Mesh(new T.CylinderGeometry(0.28, 0.18, 0.9, 14), gold);
    stack.position.set(0, 2.5, 1.2);
    grp.add(stack);

    const bumper = new T.Mesh(new T.ConeGeometry(0.95, 0.75, 4), red);
    bumper.rotation.y = Math.PI / 4;
    bumper.rotation.x = Math.PI / 2;
    bumper.position.set(0, 0.65, 2.45);
    grp.add(bumper);

    const wheels = [];
    const wheelGeo = new T.CylinderGeometry(0.45, 0.45, 0.24, 16);
    [-1.4, 0, 1.4].forEach((z) => {
      [-1.08, 1.08].forEach((x) => {
        const w = new T.Mesh(wheelGeo, gold);
        w.rotation.z = Math.PI / 2;
        w.position.set(x, 0.45, z);
        grp.add(w);
        wheels.push(w);
      });
    });
    grp.userData.wheels = wheels;
    return castAll(grp);
  }

  // طائرة كرتونية ثلاثية الأبعاد بمروحة دوارة وأجنحة ملونة
  function buildPlane3D() {
    const T = getT();
    const grp = new T.Group();
    const sky = new T.MeshStandardMaterial({ color: 0x0284C7, roughness: 0.35 });
    const gold = new T.MeshStandardMaterial({ color: 0xFBBF24, roughness: 0.3, metalness: 0.35 });
    const white = new T.MeshStandardMaterial({ color: 0xFFFFFF, roughness: 0.4 });

    const body = new T.Mesh(new T.CylinderGeometry(0.45, 0.68, 2.8, 16), sky);
    body.rotation.x = Math.PI / 2;
    grp.add(body);

    const wing = new T.Mesh(new T.BoxGeometry(4.2, 0.16, 0.95), gold);
    wing.position.set(0, 0.1, 0.2);
    grp.add(wing);

    const tailV = new T.Mesh(new T.BoxGeometry(0.14, 0.85, 0.65), gold);
    tailV.position.set(0, 0.55, -1.25);
    grp.add(tailV);

    const cabin = new T.Mesh(new T.SphereGeometry(0.52, 14, 12), white);
    cabin.position.set(0, 0.55, 0.1);
    cabin.scale.set(0.85, 0.75, 1.2);
    grp.add(cabin);

    const prop = new T.Group();
    const blade1 = new T.Mesh(new T.BoxGeometry(1.5, 0.14, 0.06), white);
    const blade2 = new T.Mesh(new T.BoxGeometry(0.14, 1.5, 0.06), white);
    prop.add(blade1, blade2);
    prop.position.set(0, 0, 1.48);
    grp.add(prop);
    grp.userData.propeller = prop;
    return castAll(grp);
  }

  // أرنب 3D مفصلي + جزر سحري يتطور حجمه مع التقدم
  function buildBunny3D() {
    const T = getT();
    const grp = new T.Group();
    const fur = new T.MeshStandardMaterial({ color: 0xD4A373, roughness: 0.8 });
    const cream = new T.MeshStandardMaterial({ color: 0xFFF8EB, roughness: 0.8 });
    const pink = new T.MeshStandardMaterial({ color: 0xFB7185, roughness: 0.6 });
    const dark = new T.MeshStandardMaterial({ color: 0x1E293B, roughness: 0.3 });

    const body = new T.Mesh(new T.SphereGeometry(0.75, 16, 14), fur);
    body.scale.set(0.95, 1.15, 0.9);
    body.position.y = 0.95;
    grp.add(body);

    const belly = new T.Mesh(new T.SphereGeometry(0.54, 14, 12), cream);
    belly.position.set(0, 0.9, 0.34);
    grp.add(belly);

    const head = new T.Mesh(new T.SphereGeometry(0.62, 16, 14), fur);
    head.position.set(0, 1.9, 0.15);
    grp.add(head);

    [-0.25, 0.25].forEach((x, idx) => {
      const ear = new T.Mesh(new T.CylinderGeometry(0.14, 0.18, 0.92, 12), fur);
      ear.position.set(x * 1.4, 2.55, 0.05);
      ear.rotation.z = idx === 0 ? 0.25 : -0.25;
      grp.add(ear);
      const eye = new T.Mesh(new T.SphereGeometry(0.085, 10, 10), dark);
      eye.position.set(x, 2.02, 0.67);
      grp.add(eye);
      const foot = new T.Mesh(new T.SphereGeometry(0.24, 10, 10), cream);
      foot.scale.set(1, 0.6, 1.5);
      foot.position.set(x * 1.4, 0.16, 0.25);
      grp.add(foot);
    });

    const nose = new T.Mesh(new T.SphereGeometry(0.08, 10, 10), pink);
    nose.position.set(0, 1.88, 0.76);
    grp.add(nose);

    const tail = new T.Mesh(new T.SphereGeometry(0.22, 10, 10), cream);
    tail.position.set(0, 0.7, -0.68);
    grp.add(tail);

    return castAll(grp);
  }

  function buildCarrot3D() {
    const T = getT();
    const grp = new T.Group();
    const orange = new T.Mesh(
      new T.ConeGeometry(0.22, 0.95, 12),
      new T.MeshStandardMaterial({ color: 0xF97316, roughness: 0.45 })
    );
    orange.rotation.x = Math.PI;
    orange.position.y = 0.5;
    const leaf = new T.Mesh(
      new T.SphereGeometry(0.22, 10, 8),
      new T.MeshStandardMaterial({ color: 0x22C55E, roughness: 0.6 })
    );
    leaf.position.y = 1.05;
    grp.add(orange, leaf);
    return castAll(grp);
  }

  // غواصة 3D لأعماق البحر
  function buildSubmarine3D() {
    const T = getT();
    const grp = new T.Group();
    const gold = new T.MeshStandardMaterial({ color: 0xF59E0B, roughness: 0.3, metalness: 0.25 });
    const glass = new T.MeshStandardMaterial({ color: 0xBAE6FD, roughness: 0.1, emissive: 0x38BDF8, emissiveIntensity: 0.35 });
    const teal = new T.MeshStandardMaterial({ color: 0x0EA5A4, roughness: 0.4 });

    const hull = new T.Mesh(new T.SphereGeometry(1.1, 18, 14), gold);
    hull.scale.set(1.5, 0.9, 0.9);
    grp.add(hull);

    const tower = new T.Mesh(new T.CylinderGeometry(0.35, 0.42, 0.7, 14), teal);
    tower.position.set(0, 0.9, 0);
    grp.add(tower);

    const windowMesh = new T.Mesh(new T.SphereGeometry(0.42, 12, 12), glass);
    windowMesh.position.set(1.15, 0.08, 0);
    grp.add(windowMesh);

    const prop = new T.Mesh(new T.BoxGeometry(0.12, 0.95, 0.2), teal);
    prop.position.set(-1.75, 0, 0);
    grp.add(prop);
    grp.userData.prop = prop;
    return castAll(grp);
  }

  // صدفة بحر 3D تفتح كاشفة لؤلؤة متوهجة
  function buildClam3D() {
    const T = getT();
    const grp = new T.Group();
    const shellMat = new T.MeshStandardMaterial({ color: 0xFDE2E4, roughness: 0.45 });
    const pearlMat = new T.MeshStandardMaterial({ color: 0xFFFFFF, emissive: 0xFEF3C7, emissiveIntensity: 0.45, roughness: 0.15 });
    const bottom = new T.Mesh(new T.CylinderGeometry(0.85, 0.65, 0.25, 16), shellMat);
    const lid = new T.Mesh(new T.CylinderGeometry(0.85, 0.65, 0.2, 16), shellMat);
    lid.position.set(-0.4, 0.45, 0);
    lid.rotation.z = 0.6;
    const pearl = new T.Mesh(new T.SphereGeometry(0.32, 16, 14), pearlMat);
    pearl.position.set(0, 0.34, 0);
    grp.add(bottom, lid, pearl);
    grp.userData.lid = lid;
    grp.userData.pearl = pearl;
    return castAll(grp);
  }

  // منطاد 3D
  function buildBalloon3D() {
    const T = getT();
    const grp = new T.Group();
    const env = new T.Mesh(
      new T.SphereGeometry(1.45, 18, 16),
      new T.MeshStandardMaterial({ color: 0xFB923C, roughness: 0.5 })
    );
    env.scale.set(1, 1.22, 1);
    env.position.y = 2.1;
    const stripe = new T.Mesh(
      new T.TorusGeometry(1.44, 0.14, 10, 24),
      new T.MeshStandardMaterial({ color: 0x38BDF8, roughness: 0.4 })
    );
    stripe.rotation.x = Math.PI / 2;
    stripe.position.y = 2.15;
    const basket = new T.Mesh(
      new T.BoxGeometry(0.95, 0.72, 0.95),
      new T.MeshStandardMaterial({ color: 0x92400E, roughness: 0.85 })
    );
    basket.position.y = 0.36;
    const flame = new T.Mesh(
      new T.ConeGeometry(0.22, 0.48, 10),
      new T.MeshBasicMaterial({ color: 0xFBBF24 })
    );
    flame.position.y = 0.95;
    grp.add(env, stripe, basket, flame);
    grp.userData.flame = flame;
    return castAll(grp);
  }

  // سفينة شراعية 3D
  function buildShip3D() {
    const T = getT();
    const grp = new T.Group();
    const wood = new T.MeshStandardMaterial({ color: 0x9A5B25, roughness: 0.75 });
    const sailMat = new T.MeshStandardMaterial({ color: 0xFFFFFF, roughness: 0.5 });
    const teal = new T.MeshStandardMaterial({ color: 0x0EA5A4, roughness: 0.5 });

    const hull = new T.Mesh(new T.BoxGeometry(1.6, 0.8, 3.2), wood);
    hull.position.y = 0.3;
    const mast = new T.Mesh(new T.CylinderGeometry(0.08, 0.1, 2.8, 10), wood);
    mast.position.set(0, 1.8, 0.1);
    const sail = new T.Mesh(new T.BoxGeometry(1.9, 1.5, 0.12), sailMat);
    sail.position.set(0, 1.85, 0.2);
    const flag = new T.Mesh(new T.BoxGeometry(0.7, 0.35, 0.08), teal);
    flag.position.set(0.35, 3.1, 0.1);
    grp.add(hull, mast, sail, flag);
    return castAll(grp);
  }

  // صاروخ فضاء 3D
  function buildRocket3D() {
    const T = getT();
    const grp = new T.Group();
    const white = new T.MeshStandardMaterial({ color: 0xF8FAFC, roughness: 0.3 });
    const teal = new T.MeshStandardMaterial({ color: 0x0EA5A4, roughness: 0.35 });
    const gold = new T.MeshStandardMaterial({ color: 0xF59E0B, roughness: 0.3 });

    const body = new T.Mesh(new T.CylinderGeometry(0.55, 0.65, 2.1, 16), white);
    body.position.y = 1.4;
    const cone = new T.Mesh(new T.ConeGeometry(0.56, 0.9, 16), teal);
    cone.position.y = 2.9;
    const win = new T.Mesh(new T.SphereGeometry(0.26, 12, 12), new T.MeshStandardMaterial({ color: 0x38BDF8, emissive: 0x0284C7, emissiveIntensity: 0.4 }));
    win.position.set(0, 1.7, 0.5);
    [0, (Math.PI * 2) / 3, (Math.PI * 4) / 3].forEach((a) => {
      const fin = new T.Mesh(new T.BoxGeometry(0.14, 0.7, 0.55), gold);
      fin.position.set(Math.sin(a) * 0.68, 0.6, Math.cos(a) * 0.68);
      fin.rotation.y = a;
      grp.add(fin);
    });
    grp.add(body, cone, win);
    return castAll(grp);
  }

  // سلحفاة 3D لطيفة
  function buildTurtle3D() {
    const T = getT();
    const grp = new T.Group();
    const shell = new T.MeshStandardMaterial({ color: 0x15803D, roughness: 0.55 });
    const skin = new T.MeshStandardMaterial({ color: 0x86EFAC, roughness: 0.65 });
    const dome = new T.Mesh(new T.SphereGeometry(0.82, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), shell);
    dome.position.y = 0.25;
    const head = new T.Mesh(new T.SphereGeometry(0.32, 12, 12), skin);
    head.position.set(0.92, 0.45, 0);
    [[-0.45, 0.55], [0.45, 0.55], [-0.45, -0.55], [0.45, -0.55]].forEach(([x, z]) => {
      const leg = new T.Mesh(new T.CylinderGeometry(0.14, 0.16, 0.35, 10), skin);
      leg.position.set(x, 0.18, z);
      grp.add(leg);
    });
    grp.add(dome, head);
    return castAll(grp);
  }

  // ضفدع قافز 3D
  function buildFrog3D() {
    const T = getT();
    const grp = new T.Group();
    const green = new T.MeshStandardMaterial({ color: 0x22C55E, roughness: 0.55 });
    const cream = new T.MeshStandardMaterial({ color: 0xECFCCB, roughness: 0.6 });
    const eyeW = new T.MeshStandardMaterial({ color: 0xFFFFFF, roughness: 0.3 });
    const pupil = new T.MeshStandardMaterial({ color: 0x0F172A, roughness: 0.2 });

    const body = new T.Mesh(new T.SphereGeometry(0.65, 14, 12), green);
    body.scale.set(1.1, 0.72, 1.2);
    body.position.y = 0.5;
    const belly = new T.Mesh(new T.SphereGeometry(0.48, 12, 10), cream);
    belly.position.set(0, 0.38, 0.25);
    [-0.25, 0.25].forEach((x) => {
      const ew = new T.Mesh(new T.SphereGeometry(0.18, 10, 10), eyeW);
      ew.position.set(x, 0.95, 0.35);
      const ep = new T.Mesh(new T.SphereGeometry(0.09, 8, 8), pupil);
      ep.position.set(x, 0.98, 0.49);
      grp.add(ew, ep);
    });
    grp.add(body, belly);
    return castAll(grp);
  }

  // نحلة 3D بأجنحة ترفرف
  function buildBee3D() {
    const T = getT();
    const grp = new T.Group();
    const gold = new T.MeshStandardMaterial({ color: 0xFBBF24, roughness: 0.45 });
    const brown = new T.MeshStandardMaterial({ color: 0x451A03, roughness: 0.55 });
    const wingMat = new T.MeshStandardMaterial({ color: 0xFFFFFF, transparent: true, opacity: 0.78, side: T.DoubleSide });

    const body = new T.Mesh(new T.SphereGeometry(0.55, 14, 12), gold);
    body.scale.set(1.3, 0.95, 0.95);
    const stripe = new T.Mesh(new T.CylinderGeometry(0.53, 0.53, 0.26, 14), brown);
    stripe.rotation.z = Math.PI / 2;
    const wL = new T.Mesh(new T.CircleGeometry(0.48, 14), wingMat);
    wL.rotation.x = -Math.PI / 3;
    wL.position.set(-0.1, 0.62, 0.4);
    const wR = wL.clone();
    wR.position.z = -0.4;
    grp.add(body, stripe, wL, wR);
    grp.userData.wings = [wL, wR];
    return castAll(grp);
  }

  global.RNModels3D = {
    buildHeroStandee3D,
    buildTree3D,
    buildTrain3D,
    buildPlane3D,
    buildBunny3D,
    buildCarrot3D,
    buildSubmarine3D,
    buildClam3D,
    buildBalloon3D,
    buildShip3D,
    buildRocket3D,
    buildTurtle3D,
    buildFrog3D,
    buildBee3D
  };
})(window);

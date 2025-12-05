/**********************************************
 * PARAMETERS
 **********************************************/
const params = {

    shape: {
        shapeSize: { a: 2.0, b: 2.0 },

        visibility: {
            showSr_o: true,
            showSr_s: true,            
            showSs_o: true,
            showSs_s: true,
            showSf_o: true,
            showSf_s: true
        },

        geometry: {
            masStyp: "solid",
            sizStyp: "scaled",
            resScir: 36,
            thiSwal: 0.2
        },

        modification: {
            heiSsha: 0.4,
            heiSflo: 0.1,
            heiSroo: 0.2,
            scaSsha: 100.0,
            rotSsha: 0
        },

        appearance: {
            matSs_t: "#9C4122",
            matSs_s: "#CBC297",

            matSf_t: "#5F7684",
            matSf_s: "#CBC297",

            matSr_t: "#999999",
            matSr_s: "#CBC297"
        }
    },

    base: {
        visibility: {
            showBout: true,
            showBsur: true
        },
        geometry: {
            shaBtyp: "rectangle",
            extB_l: 1,
            extB_r: 1,
            extB_u: 1,
            extB_d: 1,
            heiB: 0.2,
            radB: 1,
            rotB: 0,
            resB: 36
        },
        appearance: {
            matB_t: "#929FA5",
            matB_s: "#302835",
        }
    }
};


/**********************************************
 * THREE.JS SETUP
 **********************************************/
let scene, camera, renderer, controls;
let baseMesh, baseOutline;
let shapeMesh, shapeOutline;
let floorMesh, floorOutline;
let roofMesh, roofOutline;


function init3D() {
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf0f0f0);

    const w = 500, h = 500;

    camera = new THREE.PerspectiveCamera(45, w / h, 0.1, 100);
    camera.position.set(3, 3, 3);

    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(w, h);
    document.getElementById("preview3d").appendChild(renderer.domElement);

    controls = new THREE.OrbitControls(camera, renderer.domElement);



    animate();
}

function setTopView() {
    camera.position.set(0, 0, 10);
    camera.up.set(0, 1, 0);
    camera.lookAt(0, 0, 0);
    controls.update();
}
function setIsoView() {
    camera.position.set(5, 5, 5);
    camera.up.set(0, 0, 1);   // Z 轴向上
    camera.lookAt(0, 0, 0);
    controls.update();
}



function animate() {
    requestAnimationFrame(animate);
    renderer.render(scene, camera);
}


/**********************************************
 * Outline
 **********************************************/
function createOutline(geometry, color = 0x000000) {
    const edges = new THREE.EdgesGeometry(geometry);
    return new THREE.LineSegments(
        edges,
        new THREE.LineBasicMaterial({ color, linewidth: 1 })
    );
}

/**********************************************
 * Build materials (top/bottom/exterior/interior)
 **********************************************/
function buildMaterials(top, side) {
    return [
        new THREE.MeshBasicMaterial({ color: top }), 
        new THREE.MeshBasicMaterial({ color: side }) 
    ];
}

/**********************************************
 * Base Geometry
 **********************************************/
function buildBaseGeometry() {
    const g = params.base.geometry;
    const { a, b } = params.shape.shapeSize;

    const xL = -a / 2 - g.extB_l;
    const xR =  a / 2 + g.extB_r;
    const yD = -b / 2 - g.extB_d;
    const yU =  b / 2 + g.extB_u;

    // ------------------------------------------
    // 1) RECTANGLE
    // ------------------------------------------
    if (g.shaBtyp === "rectangle") {
        shape = new THREE.Shape([
            new THREE.Vector2(xL, yD),
            new THREE.Vector2(xR, yD),
            new THREE.Vector2(xR, yU),
            new THREE.Vector2(xL, yU)
        ]);
        return new THREE.ExtrudeGeometry(shape, { depth: g.heiB, bevelEnabled: false });
    }

    // ------------------------------------------
    // 2) ROUNDED RECTANGLE
    // ------------------------------------------
    if (g.shaBtyp === "rounded rectangle") {
        const r = g.radB;
        const shape = new THREE.Shape();

        shape.absarc(xR - r, yU - r, r, 0, Math.PI / 2);
        shape.absarc(xL + r, yU - r, r, Math.PI / 2, Math.PI);
        shape.absarc(xL + r, yD + r, r, Math.PI, 3 * Math.PI / 2);
        shape.absarc(xR - r, yD + r, r, 3 * Math.PI / 2, Math.PI * 2);

        return new THREE.ExtrudeGeometry(shape, { depth: g.heiB, bevelEnabled: false });
    }

    // ------------------------------------------
    // 3) ELLIPSE
    // ------------------------------------------
    if (g.shaBtyp === "ellipse") {
        const res = g.resB;
        const shape = new THREE.Shape();
        const pts = [];

        for (let i = 0; i < res; i++) {
            const ang = i / res * Math.PI * 2;
            const x = Math.cos(ang) * (a / 2);
            const y = Math.sin(ang) * (b / 2);
            pts.push(new THREE.Vector2(x, y));
        }
        shape.setFromPoints(pts);
        return new THREE.ExtrudeGeometry(shape, { depth: g.heiB, bevelEnabled: false });
    }

}

/**********************************************
 * Base Mesh
 **********************************************/
function buildBase() {

    // remove
    if (baseMesh) scene.remove(baseMesh);
    if (baseOutline) scene.remove(baseOutline);

    const geom = buildBaseGeometry();
    const mats = buildMaterials(
        params.base.appearance.matB_t,
        params.base.appearance.matB_s
    );

    // mesh
    baseMesh = new THREE.Mesh(geom, mats);

    // outline
    baseOutline = createOutline(geom, 0x000000);

    // Position
    baseMesh.position.z = 0;
    baseOutline.position.z = 0;

    // visibility
    const showSurface = params.base.visibility.showBsur;
    const showOutline = params.base.visibility.showBout;

    if (showSurface) scene.add(baseMesh);
    if (showOutline) scene.add(baseOutline);
}


/**********************************************
 * SHAPE / FLOOR / ROOF GEOMETRY
 **********************************************/
function computeOuterScale() {
    const { a, b } = params.shape.shapeSize;
    const siz = params.shape.geometry.sizStyp;
    const scaR = params.shape.modification.scaSsha / 100;

    let scaX = 1, scaY = 1;
    let radCir = (a * scaR) / 2;

    if (siz === "horizontal") radCir = (a * scaR) / 2;
    if (siz === "vertical")   radCir = (b * scaR) / 2;

    if (siz === "smaller" && a > b) radCir = (b * scaR) / 2;
    if (siz === "bigger"  && a < b) radCir = (b * scaR) / 2;

    if (siz === "scaled") scaY = b / a;

    return { radCir, scaX, scaY };
}

function computeVoidRadius(radCir) {
    const wall = params.shape.geometry.thiSwal;
    const res  = params.shape.geometry.resScir;

    const ang = (90 - 180 / res) * Math.PI / 180;
    const insVoi = wall / Math.sin(ang);
    const radVoi = Math.max(0.01, radCir - insVoi);

    return { radVoi, insVoi };
}

function computeVoidScale(radCir, radVoi, scaX, scaY, insVoi) {
    const { a, b } = params.shape.shapeSize;

    let scaXv = scaX, scaYv = scaY;

    if (a <= b) scaYv = (radCir * scaY - insVoi) / radVoi;
    else        scaXv = (radCir * scaX - insVoi) / radVoi;

    return { scaXv, scaYv };
}

function buildShapeGeometry(type) {

    const res = params.shape.geometry.resScir;
    const mas = params.shape.geometry.masStyp;

    // ===== 1) 外圈 =====
    const { radCir, scaX, scaY } = computeOuterScale();

    // ===== 2) 内圈 =====
    const { radVoi, insVoi } = computeVoidRadius(radCir);
    const { scaXv, scaYv } = computeVoidScale(radCir, radVoi, scaX, scaY, insVoi);

    // ===== 3) 构造椭圆点 =====
    function ellipsePoints(R, sx, sy) {
        const pts = [];
        for (let i = 0; i < res; i++) {
            const ang = (i / res) * Math.PI * 2;
            pts.push(new THREE.Vector2(
                Math.cos(ang) * R * sx,
                Math.sin(ang) * R * sy
            ));
        }
        return pts;
    }

    const outerPts = ellipsePoints(radCir, scaX, scaY);
    const innerPts = ellipsePoints(radVoi, scaXv, scaYv);

    let shape2D;

    // ======================================================
    //  CASE A: floor → ALWAYS USE INNER
    // ======================================================
    if (type === "floor") {
        shape2D = new THREE.Shape(innerPts);
    }

    // ======================================================
    //  CASE B: roof → ALWAYS USE OUTER
    // ======================================================
    else if (type === "roof") {
        shape2D = new THREE.Shape(outerPts);
    }

    // ======================================================
    //  CASE C: shape → controlled by masStyp
    // ======================================================
    else if (type === "shape") {

        if (mas === "solid") {
            shape2D = new THREE.Shape(outerPts);
        }
        else if (mas === "void") {
            shape2D = new THREE.Shape(innerPts);
        }
        else if (mas === "wall") {
            shape2D = new THREE.Shape(outerPts);
            shape2D.holes.push(new THREE.Path(innerPts));
        }
        else {
            shape2D = new THREE.Shape(outerPts);
        }
    }

    // ===== 5) extrusion =====
    const H =
        type === "shape" ? params.shape.modification.heiSsha :
        type === "floor" ? params.shape.modification.heiSflo :
        type === "roof"  ? params.shape.modification.heiSroo :
        0.1;

    return new THREE.ExtrudeGeometry(shape2D, {
        depth: H,
        bevelEnabled: false
    });
}


/**********************************************
 * BUILD LAYER (floor/shape/roof)
 **********************************************/
function buildLayer(type) {

    // remove
    if (type === "shape") {
        if (shapeMesh) scene.remove(shapeMesh);
        if (shapeOutline) scene.remove(shapeOutline);
    }
    if (type === "floor") {
        if (floorMesh) scene.remove(floorMesh);
        if (floorOutline) scene.remove(floorOutline);
    }
    if (type === "roof") {
        if (roofMesh) scene.remove(roofMesh);
        if (roofOutline) scene.remove(roofOutline);
    }

    const geom = buildShapeGeometry(type);

    // MATERIALS
    let mats = null;

    if (type === "shape") {
        mats = buildMaterials(
            params.shape.appearance.matSs_t,
            params.shape.appearance.matSs_s
        );
    }
    else if (type === "floor") {
        mats = buildMaterials(
            params.shape.appearance.matSf_t,
            params.shape.appearance.matSf_s
        );
    }
    else {
        mats = buildMaterials(
            params.shape.appearance.matSr_t,
            params.shape.appearance.matSr_s
        );
    }

    const mesh = new THREE.Mesh(geom, mats);
    const outline = createOutline(geom);

    const B = params.base.geometry.heiB;
    const S = params.shape.modification.heiSsha;

    let z =
        type === "floor" ? B :
        type === "shape" ? B :
        B + S;

    mesh.position.z = z;
    outline.position.z = z;

    mesh.rotation.z = THREE.MathUtils.degToRad(params.shape.modification.rotSsha);
    outline.rotation.z = mesh.rotation.z;
    
    // --------------------------
    // Visibility 开关控制
    // --------------------------
    let showOutline = false;
    let showSurface = false;

    if (type === "shape") {
        showOutline = params.shape.visibility.showSs_o;
        showSurface = params.shape.visibility.showSs_s;
    }
    if (type === "floor") {
        showOutline = params.shape.visibility.showSf_o;
        showSurface = params.shape.visibility.showSf_s;
    }
    if (type === "roof") {
        showOutline = params.shape.visibility.showSr_o;
        showSurface = params.shape.visibility.showSr_s;
    }

    if (showSurface) scene.add(mesh);
    if (showOutline) scene.add(outline);

    // --------------------------
    // 保存引用
    // --------------------------
    if (type === "shape") {
        shapeMesh = mesh;
        shapeOutline = outline;
    }
    if (type === "floor") {
        floorMesh = mesh;
        floorOutline = outline;
    }
    if (type === "roof") {
        roofMesh = mesh;
        roofOutline = outline;
    }
}



/**********************************************
 * UPDATE SCENE
 **********************************************/
function updateScene() {
    buildBase();
    buildLayer("floor");
    buildLayer("shape");
    buildLayer("roof");
}


/**********************************************
 * BIND UI
 **********************************************/
function bindUI() {
    document.querySelectorAll("[data-param]").forEach(el => {

        const key = el.dataset.param;

        el.addEventListener("input", () => {
            const path = key.split(".");
            let obj = params;

            for (let i = 0; i < path.length - 1; i++)
                obj = obj[path[i]];

            obj[path[path.length - 1]] =
                el.type === "checkbox" ? el.checked :
                el.type === "range"    ? parseFloat(el.value) :
                el.type === "color"    ? el.value :
                el.value;

            updateScene();
        });
    });
}

function bindViewButtons() {
    document.getElementById("viewTop").onclick = () => setTopView();
    document.getElementById("viewIso").onclick = () => setIsoView();
}

/**********************************************
 * START
 **********************************************/
window.onload = () => {
    init3D();
    bindUI();
    bindViewButtons();
    updateScene();

    setIsoView();
};

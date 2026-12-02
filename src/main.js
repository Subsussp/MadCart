import * as THREE from 'three';
import './style.css'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { OrbitControls, PointerLockControls } from 'three/examples/jsm/Addons.js';
import * as dat from 'dat.gui'
import { Line2 } from 'three/addons/lines/Line2.js';
import { LineGeometry } from 'three/examples/jsm/lines/LineGeometry.js';
import { LineMaterial } from 'three/examples/jsm/lines/LineMaterial.js';
// import * as JXG from 'jsxgraph'

let width = window.innerWidth
let height = window.innerHeight
let throttle = 0
let PI= Math.PI
// everything that has to do with Three js and the visual state/drawing
let gui = new dat.GUI({name:'Testing'})
let statusFolder = gui.addFolder('data')
let paramFolder = gui.addFolder('param')
statusFolder.open()

// const board = JXG.JSXGraph.initBoard('jxgbox', {
//     boundingbox: [-13, 700, 13, -700],
//     axis: true,
//     showCopyright: false
// });



function pacejka(x) {
    let b = 0.1;
    let c =1.7;
    let e = -10;
    let d = 664.770726;
    
    return d * Math.sin(
        c * Math.atan(
            b * x - e * (b * x - Math.atan(b * x))
        )
    );
}
// let xAxis = board.defaultAxes.x;
// let yAxis = board.defaultAxes.y;
// yAxis.defaultTicks.setAttribute({
//     label: {
//         strokeColor: 'white'
//     }
// });
// xAxis.defaultTicks.setAttribute({
//     label: {
//         strokeColor: 'white'
//     }
// });
// let point = board.create('point', [0,
//     pacejka(0)], {
//     name: 'P',
//     size: 5,
//     color: 'red'
// });
// let curve = board.create('functiongraph', [pacejka, -13, 13]);

let renderer = new THREE.WebGLRenderer({antialias:true})
renderer.setSize(window.innerWidth,window.innerHeight)
let scene = new THREE.Scene()
let povcamera = new THREE.PerspectiveCamera(75,width/height,0.1,1000)
let camera = new THREE.PerspectiveCamera(75,width/height,0.1,1000)
let grid = new THREE.GridHelper(400,200)
let worldAxes = new THREE.AxesHelper()
let axes = new THREE.AxesHelper()
let sun = new THREE.DirectionalLight("white")
const controls = new OrbitControls( camera, renderer.domElement );
const pcontrols = new PointerLockControls( povcamera, renderer.domElement );
let roup = new THREE.Group()

let x = .252;
let z= 0.19;
let rayLen = .5
let points = [new THREE.Vector3(x,0.1,z),new THREE.Vector3(x ,-rayLen,z)]
let points2 = [new THREE.Vector3(-x - 0.016,0.1,z),new THREE.Vector3(-x - 0.016,-rayLen,z)]

let ray = new THREE.Raycaster(points[0],points[1],0,1.0)
let ray2 = new THREE.Raycaster(points2[0],points2[1],0,1.0)
// ray.setFromCamera(camera)
let buffer  =new THREE.BufferGeometry()
let buffer2  =new THREE.BufferGeometry()
buffer.setFromPoints(points)
buffer2.setFromPoints(points2)
let rayhelper = new THREE.Line(buffer,new THREE.LineBasicMaterial({color:"white"}))
let rayhelper2 = new THREE.Line(buffer2,new THREE.LineBasicMaterial({color:"white"}))
// roup.add(ray)

povcamera.position.set(0,0.7,-.20)
povcamera.lookAt(0,0,1)
// povcamera.lookAt(0,0.5,-.9)
camera.position.set(0,1,-0.1)
// camera.lookAt(0,0.5,0)
scene.add(grid)
scene.add(worldAxes)
scene.add(sun)

let dracoLoader = new DRACOLoader()
let loader = new GLTFLoader()
document.getElementById('app').appendChild(renderer.domElement)
document.querySelector('.dg.ac').appendChild(gui.domElement)

dracoLoader.setDecoderPath(
  'https://www.gstatic.com/draco/versioned/decoders/1.5.7/'
); 
loader.setDRACOLoader(dracoLoader);
let chelper = new THREE.CameraHelper(camera)

// let data = await loader.loadAsync("/assets/Crazy_Cart.glb")
let data = await loader.loadAsync("/assets/redCartv5.glb")
let crazyCart = data.scene
let cccGroup = new THREE.Group()

let box = new THREE.Box3().setFromObject(crazyCart)
let boxhelper = new THREE.Box3Helper(box,new THREE.Color('yellow')) 
let things = new THREE.Vector3()
box.getSize(things)

let ccScene = crazyCart
// cccGroup.add(boxhelper);
cccGroup.add(ccScene);
cccGroup.add(povcamera)
ccScene.rotateOnWorldAxis(new THREE.Vector3(0,1,0),PI)
cccGroup.add(rayhelper)
cccGroup.add(rayhelper2)
cccGroup.add(axes)

scene.add(cccGroup)
scene.add(camera)
// scene.add(povcamera)

// everything is in SI units

let CFG = {
    dt: 1 / 120 * 1000, // this is in ms
    gravity: -9.81,
    mass: 150,
    casterTrail: 0.038,
    // maxTorqu:3800, // in Newton
    frontStiffness: 900,
    casterStiffness: 500,
    TUNE: {
        assist: 0.6,
        loose: 0.4,
        staticFriction: 0.9,

    },
    barYawDamping: 1.5,
    casterAlignRate: 10,
    casterLockRate: 40, 
    casterGripLoss: 0.2,
    // loadFront: 1/3,
    loadFront: 0.470,
    loadCaster: 0.265,
    // loadCaster: 1/3,
    yaw: 0,
    airDrag:2,
    KineticFriction:0.7
}

let Cart = function(mass,mesh){
    this.mesh = mesh
    this.mass = mass

    this.FxCart = 0.0; this.FzCart = 0.0;
    this.vx = 0.0;this.x = 0.0
    this.vy = 0.0;this.y = 0.0
    this.vz = 0.0; this.z = 0.0
    this.az= 0.0
    this.prevX = 0.0;this.prevY = 0.0;this.prevZ = 0.0;
    this.prevYaw = 0;this.yaw = 0;
    this.prevSteeringAngle = 0;this.steeringAngle = 0;
    this.motorForce = new THREE.Vector3(0,0,0)
    this.parts =[new wheel(0.5,0.09647,this.mass,50,CFG.loadFront,0,4.2), new wheel(0.2,0.037988,this.mass,0,CFG.loadCaster,2.5,-2),new wheel(0.2,0.037988,this.mass,0,CFG.loadCaster,-2.5,-2)]
    
    this.Inertia = 1/12 * this.mass * (0.627309 ** 2 +  0.885311 ** 2)
    this.spin = 0;
    this.bar= 0;

    // for drawing and better visuals
    this.FrontWheelDirection = new THREE.Vector3(0,0,1);
    this.SideVector = new THREE.Vector3(-1,0,0);

}

let wheel = function(mass,radius,cartMass,maxTorque,loadDistruption,xToCm,yToCm){
    this.mass = mass
    this.radius = radius
    this.cartMass = cartMass

    this.Fx = 0;this.Fz = 0;
    this.rx = 0;this.rz = 0;
    this.angle = 0;this.prevAngle = 0;
    this.isPoweredWheel = maxTorque > 0
    this.isSliding = false;
    this.load = ((this.cartMass + this.mass) * loadDistruption * -CFG.gravity) ;
    this.maxKineticFrictionForce = ((this.cartMass + this.mass) * loadDistruption * -CFG.gravity) * CFG.KineticFriction;
    this.prevAngularV = 0;
    this.heading = 0; 
    this.slipAngle = 0
    this.slipRatio = 0
    this.angularV = 0
    this.cordsToCm = new THREE.Vector3(xToCm,0,yToCm)
    this.maxTorque = maxTorque 
    this.momentOfinertia = 1/2 * this.mass * radius * radius
}
wheel.prototype.updateSlipping = function (throttle) {

    if(this.maxTorque / this.radius * throttle > this.maxStaticFrictionForce){
        this.isSliding = true
        // change to kintic friction
    }else if(this.isSliding && (this.maxTorque / this.radius * throttle) <= this.maxStaticFrictionForce){
        this.isSliding = false
    }
}
const angleToVelocity = (heading, vx, vz) =>
  Math.atan2(vx * Math.cos(heading) - vz * Math.sin(heading),
             vx * Math.sin(heading) + vz * Math.cos(heading));
function wrapAngle(angle) {
  return Math.atan2(Math.sin(angle), Math.cos(angle));
}
function wheelForce(c,w,throttle,dt = 1/120) {
    let vx = c.vx + c.spin * w.cordsToCm.z
    let vz = c.vz - c.spin * w.cordsToCm.x 
    let v = Math.hypot(vx,vz) // contact point direction
           
    let driveForce = w.isPoweredWheel ? Math.min( w.maxTorque / w.radius * throttle , w.load * CFG.TUNE.staticFriction) : 0
    let latForce = 0;

    let r = w.cordsToCm.clone().applyAxisAngle( // location of the wheel relative to the cart 
        new THREE.Vector3(0, 1, 0),
        wrapAngle(c.yaw)
    );
    w.r = r
    
    if (w.isPoweredWheel){
        w.heading = ccBody.yaw + ccBody.steeringAngle
        latForce = -pacejka(Math.abs(w.slipAngle) /Math.PI * 180,w.maxStaticFrictionForce) * Math.sign(w.slipAngle) * throttle
    }else{
        if(v > 0.2){
            let err = wrapAngle((((-Math.atan2(vz, vx))) + Math.PI/ 2 ) - w.heading)                
            w.heading += wrapAngle(err * CFG.casterAlignRate * dt)
            w.heading += wrapAngle(c.yaw - w.heading) * (1- CFG.TUNE.loose);
            let rollZ = Math.cos(w.heading);
            let rollX = Math.sin(w.heading)
            let perprollX = Math.sin(w.heading + 1/2 * PI)
            let perprollZ = Math.sin(w.heading + 1/2 * PI)
            latForce =(vx * -rollZ + vz * rollX )* -1 *  Math.hypot(perprollX,perprollZ)
        }
        
    }
    
    // w.isPoweredWheel && console.log(r.z);    
    let slipAngle = wrapAngle(-Math.atan2(vz, vx) - c.heading)
    // let omega = new THREE.Vector3(
    //     0,
    //     c.angularV,
    //     0
    // );

    // let rotationalVelocity = omega.clone().cross(r);
    // let vVector =  new THREE.Vector3(
    //     c.vx,
    //     0,
    //     c.vz
    // ).add(rotationalVelocity);
    // // console.log(vVector.x)
    // let angle = Math.atan2(
    //     vVector.x  * rotatedVector.z - vVector.z * rotatedVector.x,
    //     vVector.x * rotatedVector.x + vVector.z * rotatedVector.z
    // );

    w.slipAngle = Number.isNaN(slipAngle) ? 0 : Math.abs(slipAngle) > 0.00001 ? slipAngle:0;
    
    
    // // let latForce = -pacejka(Math.abs(w.slipAngle) /Math.PI * 180,w.maxStaticFrictionForce) * throttle * c.SideVector.x 
    // // point.moveTo([w.slipAngle /Math.PI * 180,-lateralForce])  
    // let forceMagnitude = Math.sqrt(
    //     driveForce ** 2 + latForce ** 2
    // );
    // if(forceMagnitude >= w.maxStaticFrictionForce){
    //     let scale = w.maxStaticFrictionForce / forceMagnitude
    //     driveForce *= scale
    //     latForce *= scale
    // }
    
    
    w.Fx = (driveForce * Math.sin(w.heading) + latForce * Math.cos(w.heading)) 
    w.Fz = driveForce * Math.cos(w.heading) - latForce * Math.sin(w.heading)
    // console.log(w.Fx);
    // console.log(w.Fz);
    
    // FzwheelFrictionForce += resultantForce 
    // c.FzCart += driveForce * Math.cos(c.steeringAngle) - latForce * Math.sin(c.steeringAngle)
    // c.FxCart += latForce * Math.cos(c.steeringAngle) + driveForce * Math.sin(yawPlusSteering)
}
function pullTheBar(b,desiredAngle) {
    if(b.rotation.x < (desiredAngle / 180 * PI)){
        b.rotation.x += desiredAngle / 180 * PI / 6
    }
}
function releaseTheBar(b,desiredAngle) {
    if(b.rotation.x > 0){
        b.rotation.x -= desiredAngle / 180 * PI / 6
    }
}
Cart.prototype.calcuateDrag = function(drag){
    this.speed = calcauteResultantVector(this.vx,this.vz)
    let Fx = -drag * this.speed * this.vx
    let Fz = -drag * this.speed * this.vz
    return [Fx,Fz]
}
// Math Functions
function calcauteResultantVector(x,y){
    return Math.hypot(x,y)
}
// function pacejka(x){
//     return D * Math.sin(C * Math.atan(B*x-E * (B*x-Math.atan(B*x))))
// }
function createHelperForVectors(start,end,color,parent = cccGroup){
    let geometry  = new LineGeometry()
    geometry.setFromPoints([start,end])
    let headingHelper = new Line2(geometry,new LineMaterial({color:color,linewidth: 5}))
    parent.add(headingHelper)
    return headingHelper
}
let ccBody = new Cart(159.7,ccScene)
// ccBody.prevY = 10
// ccBody.y = 10
// cccGroup.position.y = 10
let modelWheels = [ccScene.children[0].children[0].children[1]]
let cartFwd = createHelperForVectors(new THREE.Vector3(0,0,0),ccBody.FrontWheelDirection.clone(),"blue",scene)
let cartsd = createHelperForVectors(new THREE.Vector3(0,0,0),ccBody.SideVector.clone(),"red",scene)

let fwd = createHelperForVectors(new THREE.Vector3(0,0,0),ccBody.FrontWheelDirection.clone().multiplyScalar(5),"yellow",ccScene.children[0].children[0])
createHelperForVectors(new THREE.Vector3(0,0,0),ccBody.SideVector.clone().multiplyScalar(5),"green",ccScene.children[0].children[0])

// let forceResultant = createHelperForVectors(new THREE.Vector3(ccScene.children[0].children[0].position.x,0,ccScene.children[0].children[0].position.z),ccBody.FrontWheelDirection.clone().multiplyScalar(5),"cyan",ccScene.children[0].children[0])
let speedResultant = createHelperForVectors(new THREE.Vector3(ccScene.children[0].children[0].position.x,0,ccScene.children[0].children[0].position.z),ccBody.FrontWheelDirection.clone().multiplyScalar(5),"#FF9100",ccScene.children[0].children[0])
const slippingState = {
    get Slipping() {
        return ccBody.parts.some(wheel => wheel.isSliding);
    }
};
const throttleState = { throttle: 0 };
let throttleValue = statusFolder.add(throttleState, "throttle").step(0.001).listen();
let aabs = statusFolder.add(CFG.TUNE, 'staticFriction').step(0.001).listen();
let abs = statusFolder.add(CFG, 'barYawDamping').step(0.001).listen();
let versioned = statusFolder.add(CFG.TUNE, "assist").step(0.001).listen();
let Cx = statusFolder.add(CFG.TUNE, "loose").step(0.001).listen();
let carVelocityValue = statusFolder.add(ccBody, "vz").step(0.001).listen();
let carVelociyValue = statusFolder.add(ccBody, "vx").step(0.001).listen();
let carAValue = statusFolder.add(ccBody, "az").step(0.001).listen();

let slip = {
    get slipAngle() {
        return ccBody.parts[0].slipAngle / PI * 180;
    }
};

let slipAngle = statusFolder.add(slip, "slipAngle").listen();
let isSliding = statusFolder.add(slippingState, "Slipping").listen();
let yaw = statusFolder.add(CFG, "yaw").step(PI / 6).listen();
isSliding.domElement.style.pointerEvents = "none"
throttleValue.domElement.style.pointerEvents = "none"

console.log(cccGroup.children[0].children[0].children[1].children[4]);

// THROTTLE USING TRACKPAD PRESSURE 
// let pressure = 0
// window.addEventListener('webkitmouseforcechanged', (event) => {
//     pressure = event.webkitForce
// });

function checkCollision(){
    
}

function step(dt){
    let inputs = readInput()
    checkCollision()
    inputs.driftBar == 1 ?(CFG.TUNE.loose = 1):(CFG.TUNE.loose = 0.4)
    if(ccBody.y > 0){
        ccBody.vy += (CFG.gravity) * dt
    }else{
        ccBody.vy = 0
    }
    let totalTorqueY = -(CFG.TUNE.assist + CFG.barYawDamping * ccBody.bar) * ccBody.spin * ccBody.Inertia;
    const sinY = Math.sin(ccBody.yaw), cosY = Math.cos(ccBody.yaw);
    let [Fx,Fz] = ccBody.calcuateDrag(CFG.airDrag)
    let FznetForce = Fz
    let FxnetForce = Fx
    let netForce = 0
    let restitanceLeftover = 0

    ccBody.bar = inputs.driftBar ? 1 :0 
    
    // Calculating Traction Force generated by the friction of the wheels
    ccBody.parts.forEach((wheel,i)=>{
        wheel.updateSlipping(inputs.throttle)
        if(wheel.maxTorque === 0){
            restitanceLeftover += (wheel.momentOfinertia ) / (wheel.radius ** 2)
        }
  
        if(wheel.isSliding){
            let alpha = ((wheel.maxTorque * inputs.throttle - wheel.maxKineticFrictionForce * wheel.radius) / wheel.momentOfinertia)
            wheel.angularV += -alpha * dt
            wheel.slipRatio = -wheel.angularV * wheel.radius / (ccBody.vz || 1) - 1
            // D = wheel.maxKineticFrictionForce
            let traction = pacejka(wheel.slipAngle)            
            // point.moveTo([wheel.slipRatio])

            let resultantForce =  Math.min(wheel.maxTorque / wheel.radius * inputs.throttle,wheel.maxKineticFrictionForce)
            FznetForce +=  traction
            FznetForce +=  resultantForce * Math.sin(ccBody.yaw)
        }else{
            let r = wheel.cordsToCm.clone().applyAxisAngle(
                    new THREE.Vector3(0, 1, 0),
                    ccBody.yaw
                );

            wheelForce(ccBody,wheel,inputs.throttle,dt)
            
            // There is some issue with the victors here fix it
            // console.log(ccBody.yaw);
            // console.log(vVector.x)
            // point.moveTo([wheel.slipAngle /PI * 180,-lateralForce])  
            FxnetForce += wheel.Fx 
            FznetForce += wheel.Fz 
            
            totalTorqueY += wheel.r.z *  wheel.Fx  - wheel.r.x *  wheel.Fz ;
            // let end = new THREE.Vector3(-FxwheelFrictionForce,0, -FzwheelFrictionForce)
            // end.applyQuaternion(ccScene.children[0].children[0].getWorldQuaternion(new THREE.Quaternion()).invert())
            // let points = [
            //     new THREE.Vector3(0,0,0)
            //     ,
            //     end
            // ]
            //     forceResultant.geometry.setFromPoints(points);
        
        }
    })

    // calculating net force and accelration




    let az = FznetForce / (ccBody.mass + restitanceLeftover ) 
    let ax = FxnetForce / (ccBody.mass + restitanceLeftover ) 
    // console.log(ax );

    if(FxnetForce || FznetForce){
            let end2 = new THREE.Vector3(0,0, FznetForce / 100)
            let points2 = [
            new THREE.Vector3(0,0,0)
            ,
            end2
        ]

        cartFwd.geometry.setFromPoints(points2)
            let end3 = new THREE.Vector3(FxnetForce / 100,0, 0)

            let points3 = [
            new THREE.Vector3(0,0,0)
            ,
            end3
        ]
        cartsd.geometry.setFromPoints(points3)

        // let end = new THREE.Vector3(FxnetForce,0, FznetForce)
        // end.applyQuaternion(ccScene.children[0].children[0].getWorldQuaternion(new THREE.Quaternion()).invert())
        // let points = [
        //     new THREE.Vector3(0,0,0)
        //     ,
        //     end
        // ]
        // forceResultant.geometry.setFromPoints(points);
    }

    ccBody.az = az
    ccBody.vz += az * dt
    ccBody.vx += ax * dt
    if(ccBody.vx ||  ccBody.vz){
        let end = new THREE.Vector3(ccBody.vx,0, ccBody.vz)
        end.applyQuaternion(ccScene.children[0].children[0].getWorldQuaternion(new THREE.Quaternion()).invert())
        let points = [
            new THREE.Vector3(0,0,0)
            ,
            end
        ]
        speedResultant.geometry.setFromPoints(points);
    }
    // Calculating angular Velocity for the wheels
    ccBody.parts.forEach((wheel)=>{
        if(wheel.isSliding){

            
        }else{
            wheel.angularV += -az / wheel.radius * dt 
            wheel.slipRatio = -wheel.angularV * wheel.radius/ (ccBody.vz || 1)  - 1
        }
        wheel.prevAngle = wheel.angle
        wheel.angle += wheel.angularV * dt
    })

    // ccBody.vz = inputs.throttle && 1 / 120.    
    ccBody.prevX = ccBody.x
    ccBody.prevY = ccBody.y
    ccBody.prevZ = ccBody.z
    ccBody.prevYaw = ccBody.yaw
    ccBody.prevSteeringAngle = ccBody.steeringAngle;
    ccBody.prevAngularV = ccBody.angularV;
    // totalTorqueY = ccBody.parts[0].cordsToCm.y * FxCart 
    
    ccBody.spin = totalTorqueY / ccBody.Inertia * dt;
    
    ccBody.yaw += ccBody.spin * dt
    // ccBody.yaw = CFG.yaw
    ccBody.steeringAngle += inputs.steer * 1/2 * PI * dt;
    ccBody.x += +ccBody.vx * dt; ccBody.y += +ccBody.vy * dt; ccBody.z += +ccBody.vz * dt;

    
}
// crazyCart.traverse((child)=>(!child.isLine2 && child.children.length <= 0) ? child.visible = false : '')

function draw(alpha){
    // Front wheel 
    modelWheels[0].rotation.x = ccBody.parts[0].prevAngle + ( ccBody.parts[0].angle - ccBody.parts[0].prevAngle) * alpha
    ccScene.children[0].children[0].rotation.y = ccBody.prevSteeringAngle + (ccBody.steeringAngle - ccBody.prevSteeringAngle) * alpha
    // console.log(ccBody.prevYaw + (ccBody.yaw - ccBody.prevYaw));

    // ccScene.children[0].rotation.y = CFG.yaw 
    ccScene.children[0].rotation.y = (ccBody.prevYaw + (ccBody.yaw - ccBody.prevYaw) * alpha)
    // console.log(ccBody.parts[1].heading);
    const poweredWheel = ccBody.parts.find(wheel => wheel.isPoweredWheel)
    const lookTarget = new THREE.Vector3(
        cccGroup.position.x + poweredWheel?.r?.x,   // world position = cart position + offset
        -2,                      // wheel center height
        cccGroup.position.z + poweredWheel?.r?.z
    )
    povcamera.updateWorldMatrix(true, false)      
    povcamera.lookAt(lookTarget)
    if(ccBody.bar){
        pullTheBar(cccGroup.children[0].children[0].children[1],20,CFG.dt / 1000)
    }else{
        releaseTheBar(cccGroup.children[0].children[0].children[1],20,CFG.dt / 1000)
    }
    cccGroup.children[0].children[0].children[1].children[0].rotation.y = ccBody.parts[2].heading
    cccGroup.children[0].children[0].children[1].children[4].rotation.y = ccBody.parts[1].heading
    cccGroup.position.x = ccBody.prevX + (ccBody.x - ccBody.prevX) * alpha;
    cccGroup.position.y = ccBody.prevY + (ccBody.y - ccBody.prevY) * alpha;
    cccGroup.position.z = ccBody.prevZ + (ccBody.z - ccBody.prevZ) * -alpha;

}


let accumulator = 0;let previousT = performance.now();
animate(previousT)
function animate(time) {    
    let deltaTime =  time - previousT
    accumulator += deltaTime
    while (accumulator>= CFG.dt){
        step(CFG.dt / 1000)
        accumulator -= CFG.dt
    }
    previousT = time 
    draw(accumulator / CFG.dt)

	// controls.update();
	pcontrols.update();
    renderer.render(scene, povcamera );
    requestAnimationFrame(animate);

}



window.addEventListener('mousedown',()=>{
    controls.isLocked = true
})

window.addEventListener('mouseup',()=>{
    controls.isLocked = false
})

// Player Controls

let keys = {}
let timeHandle;
window.addEventListener('keydown',(e)=>{
    keys[e.code] = true    
    if(e.code == "KeyW"){
        if(!timeHandle){
            timeHandle = setInterval(() => {
                throttle >= 1 ? (throttle = 1) : (throttle+= + 0.0003)
            }, 1 /120 * 1000);
        }

    }
})
window.addEventListener('keyup',(e)=>{
    keys[e.code] = false
    if(e.code == "KeyW"){
        clearInterval(timeHandle)
        timeHandle = null
        throttle = 0
    }
})

function readInput(){
    throttleState.throttle = keys.KeyW ? (keys.KeyS ? (throttle - throttle / 2) : throttle) : 0
    return {throttle: keys.KeyW ? (keys.KeyS ? (throttle - throttle / 2) : throttle) : 0,steer: (keys.KeyA ? 1 : 0)-  (keys.KeyD ? 1 :0),driftBar: !!keys.Space}
}
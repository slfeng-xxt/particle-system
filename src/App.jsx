import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

const ParticleSystem3D = () => {
  const containerRef = useRef(null);
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [isHandDetected, setIsHandDetected] = useState(false);
  const [handOpenness, setHandOpenness] = useState(0.5);
  const [particleModel, setParticleModel] = useState('nebula');
  const [particleDensity, setParticleDensity] = useState(5000);
  const [spreadFactor, setSpreadFactor] = useState(50);
  const [particleColor, setParticleColor] = useState('#4a9eff');
  const [cameraReady, setCameraReady] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [showCameraPrompt, setShowCameraPrompt] = useState(true);
  const [isCameraOn, setIsCameraOn] = useState(false);
  const spreadRef = useRef(50);

  // 始终保持最新的扩散度，用于三维场景内部的动画计算
  useEffect(() => {
    spreadRef.current = spreadFactor;
  }, [spreadFactor]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let scene, camera, renderer, particleSystem, backgroundParticles;
    let animationId;
    const initialSpread = 50; // 基准大小，用于根据 spreadRef.current 做缩放

    const initScene = () => {
      scene = new THREE.Scene();
      scene.fog = new THREE.FogExp2(0x000000, 0.001);

      camera = new THREE.PerspectiveCamera(
        75,
        container.clientWidth / container.clientHeight,
        0.1,
        1000
      );
      camera.position.z = 150;

      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      renderer.setSize(container.clientWidth, container.clientHeight);
      renderer.setClearColor(0x0a0a1a, 1);
      container.appendChild(renderer.domElement);

      createBackgroundParticles();
      createParticleSystem();

      const ambientLight = new THREE.AmbientLight(0x404040, 0.5);
      scene.add(ambientLight);
    };

    const createBackgroundParticles = () => {
      const bgGeometry = new THREE.BufferGeometry();
      const bgCount = 1000;
      const bgPositions = new Float32Array(bgCount * 3);

      for (let i = 0; i < bgCount * 3; i += 3) {
        bgPositions[i] = (Math.random() - 0.5) * 500;
        bgPositions[i + 1] = (Math.random() - 0.5) * 500;
        bgPositions[i + 2] = (Math.random() - 0.5) * 300 - 100;
      }

      bgGeometry.setAttribute('position', new THREE.BufferAttribute(bgPositions, 3));

      const bgMaterial = new THREE.PointsMaterial({
        color: 0xffffff,
        size: 1,
        transparent: true,
        opacity: 0.6,
        blending: THREE.AdditiveBlending
      });

      backgroundParticles = new THREE.Points(bgGeometry, bgMaterial);
      scene.add(backgroundParticles);
    };

      const createParticleSystem = () => {
      if (particleSystem) {
        scene.remove(particleSystem);
        particleSystem.geometry.dispose();
        particleSystem.material.dispose();
      }

        const geometry = new THREE.BufferGeometry();
        const basePositions = new Float32Array(particleDensity * 3); // 原始形状
        const positions = new Float32Array(particleDensity * 3);     // 实际渲染用位置
        const colors = new Float32Array(particleDensity * 3);
        const sizes = new Float32Array(particleDensity);

      const color = new THREE.Color(particleColor);

        for (let i = 0; i < particleDensity; i++) {
        let x = 0, y = 0, z = 0;

        if (particleModel === 'nebula') {
          // 星云：三维随机云团
          const radius = Math.pow(Math.random(), 0.4) * initialSpread;
          const theta = Math.random() * Math.PI * 2;
          const phi = Math.acos(2 * Math.random() - 1);

          x = radius * Math.sin(phi) * Math.cos(theta);
          y = radius * Math.sin(phi) * Math.sin(theta);
          z = radius * Math.cos(phi);
        } else if (particleModel === 'heart') {
          // 爱心：明显的 2D 心形轮廓，略带厚度
          const t = Math.random() * Math.PI * 2;
          const scale = initialSpread / 20;
          const heartX = 16 * Math.pow(Math.sin(t), 3);
          const heartY =
            13 * Math.cos(t) -
            5 * Math.cos(2 * t) -
            2 * Math.cos(3 * t) -
            Math.cos(4 * t);

          // 让更多点集中在心形边缘
          const edgeFactor = 0.6 + Math.random() * 0.4;

          x = heartX * scale * edgeFactor;
          y = heartY * scale * edgeFactor;
          z = (Math.random() - 0.5) * (initialSpread * 0.2);
        }

          // 记录原始位置
          basePositions[i * 3] = x;
          basePositions[i * 3 + 1] = y;
          basePositions[i * 3 + 2] = z;

          // 初始时按 spreadRef.current 与 initialSpread 进行一次缩放
          const initialScale = spreadRef.current / initialSpread;
          positions[i * 3] = x * initialScale;
          positions[i * 3 + 1] = y * initialScale;
          positions[i * 3 + 2] = z * initialScale;

        const colorVariation = 0.3;
        colors[i * 3] = color.r + (Math.random() - 0.5) * colorVariation;
        colors[i * 3 + 1] = color.g + (Math.random() - 0.5) * colorVariation;
        colors[i * 3 + 2] = color.b + (Math.random() - 0.5) * colorVariation;

        sizes[i] = Math.random() * 2 + 0.5;
      }

        geometry.setAttribute('basePosition', new THREE.BufferAttribute(basePositions, 3));
        geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));

      const material = new THREE.PointsMaterial({
        size: 2,
        vertexColors: true,
        transparent: true,
        opacity: 0.8,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        sizeAttenuation: true
      });

      particleSystem = new THREE.Points(geometry, material);
      scene.add(particleSystem);
    };

    const updateParticleSpread = () => {
      if (!particleSystem) return;

      const geometry = particleSystem.geometry;
      const basePositionsAttr = geometry.getAttribute('basePosition');
      const positionsAttr = geometry.getAttribute('position');
      if (!basePositionsAttr || !positionsAttr) return;

      const basePositions = basePositionsAttr.array;
      const positions = positionsAttr.array;
      const scale = spreadRef.current / initialSpread;

      for (let i = 0; i < particleDensity; i++) {
        const baseX = basePositions[i * 3];
        const baseY = basePositions[i * 3 + 1];
        const baseZ = basePositions[i * 3 + 2];

        positions[i * 3] = baseX * scale;
        positions[i * 3 + 1] = baseY * scale;
        positions[i * 3 + 2] = baseZ * scale;
      }

      positionsAttr.needsUpdate = true;
    };

    const animate = () => {
      animationId = requestAnimationFrame(animate);

      if (particleSystem) {
        if (particleModel === 'nebula') {
          // 星云：缓慢三维旋转
          particleSystem.rotation.y += 0.001;
          particleSystem.rotation.x += 0.0005;
        } else if (particleModel === 'heart') {
          // 爱心：保持基本朝向，只做轻微摆动，方便看清轮廓
          particleSystem.rotation.x = 0;
          particleSystem.rotation.z = 0;
        }
        updateParticleSpread();
      }

      if (backgroundParticles) {
        backgroundParticles.rotation.y += 0.0002;
      }

      renderer.render(scene, camera);
    };

    const handleResize = () => {
      if (!container) return;
      camera.aspect = container.clientWidth / container.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth, container.clientHeight);
    };

    initScene();
    animate();
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(animationId);
      if (renderer) {
        container?.removeChild(renderer.domElement);
        renderer.dispose();
      }
    };
  }, [particleDensity, particleModel, particleColor]);

  useEffect(() => {
    let stream;
    let detecting = false;

    const detectHand = () => {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      if (!video || !canvas) return;

      const ctx = canvas.getContext('2d');
      
      const detect = () => {
        if (!detecting) return;
        
        if (video.readyState === video.HAVE_ENOUGH_DATA) {
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
          ctx.drawImage(video, 0, 0);

          const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const data = imageData.data;

          let skinPixels = 0;

          for (let i = 0; i < data.length; i += 4) {
            const r = data[i];
            const g = data[i + 1];
            const b = data[i + 2];

            if (r > 95 && g > 40 && b > 20 && 
                r > g && r > b && 
                Math.abs(r - g) > 15) {
              skinPixels++;
            }
          }

          const totalPixels = data.length / 4;
          const skinRatio = skinPixels / totalPixels;

          if (skinRatio > 0.1) {
            setIsHandDetected(true);
            const openness = Math.min(skinRatio * 5, 1);
            setHandOpenness(openness);
            const newSpread = 30 + openness * 70;
            setSpreadFactor(newSpread);
          } else {
            setIsHandDetected(false);
          }
        }

        requestAnimationFrame(detect);
      };

      detect();
    };

    const stopCamera = () => {
      detecting = false;
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
        stream = null;
      }
      if (videoRef.current) {
        videoRef.current.pause();
        videoRef.current.srcObject = null;
      }
      setCameraReady(false);
      setIsHandDetected(false);
      setShowCameraPrompt(false);
      setCameraError('');
    };

    const startCamera = async () => {
      try {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          setCameraError('您的浏览器不支持摄像头访问');
          setShowCameraPrompt(false);
          return;
        }

        setShowCameraPrompt(true);
        setCameraError('');

        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            width: { ideal: 320 },
            height: { ideal: 240 },
            facingMode: 'user'
          }
        });

        const video = videoRef.current;

        if (video) {
          video.srcObject = stream;
          // 一旦拿到流就认为摄像头已就绪，先让预览展示出来
          setCameraReady(true);
          setCameraError('');
          setShowCameraPrompt(false);

          // 有些浏览器必须在 metadata 就绪后才能正常播放
          video.onloadedmetadata = () => {
            video
              .play()
              .catch((playErr) => {
                console.warn('视频播放被浏览器限制，但流已获取:', playErr);
              });
          };

          detecting = true;
          detectHand();
        }
      } catch (err) {
        console.error('摄像头访问失败:', err);
        if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
          setCameraError('请允许访问摄像头权限');
        } else if (err.name === 'NotFoundError') {
          setCameraError('未检测到摄像头设备');
        } else {
          setCameraError('摄像头启动失败');
        }
        setShowCameraPrompt(false);
        setCameraReady(false);
      }
    };

    if (isCameraOn) {
      startCamera();
    } else {
      stopCamera();
    }

    return () => {
      stopCamera();
    };
  }, [isCameraOn]);

  return (
    <div style={styles.container}>
      <div ref={containerRef} style={styles.canvas} />

      {/* 控制面板 */}
      <div style={styles.controlPanel}>
        <h2 style={styles.title}>
          <span style={styles.titleIcon}>✨</span> 粒子控制台
        </h2>

        {/* 粒子模型选择 */}
        <div style={styles.section}>
          <label style={styles.label}>粒子模型</label>
          <div style={styles.buttonGroup}>
            <button
              onClick={() => setParticleModel('nebula')}
              style={{
                ...styles.button,
                ...(particleModel === 'nebula' ? styles.buttonActive : {}),
                ...(particleModel === 'nebula' ? styles.buttonActiveNebula : {})
              }}
            >
              🌌 星云
            </button>
            <button
              onClick={() => setParticleModel('heart')}
              style={{
                ...styles.button,
                ...(particleModel === 'heart' ? styles.buttonActive : {}),
                ...(particleModel === 'heart' ? styles.buttonActiveHeart : {})
              }}
            >
              💖 爱心
            </button>
          </div>
        </div>

        {/* 粒子密度 */}
        <div style={styles.section}>
          <label style={styles.label}>粒子密度: {particleDensity}</label>
          <input
            type="range"
            min="1000"
            max="10000"
            step="500"
            value={particleDensity}
            onChange={(e) => setParticleDensity(Number(e.target.value))}
            style={styles.slider}
          />
        </div>

        {/* 摄像头控制 */}
        <div style={styles.section}>
          <label style={styles.label}>摄像头控制</label>
          <button
            onClick={() => setIsCameraOn((prev) => !prev)}
            style={{
              ...styles.button,
              ...(isCameraOn ? styles.buttonActive : {})
            }}
          >
            {isCameraOn ? '关闭摄像头' : '开启摄像头'}
          </button>
        </div>

        {/* 扩散度 */}
        <div style={styles.section}>
          <label style={styles.label}>扩散度: {spreadFactor.toFixed(0)}</label>
          <input
            type="range"
            min="20"
            max="150"
            value={spreadFactor}
            onChange={(e) => setSpreadFactor(Number(e.target.value))}
            style={styles.slider}
          />
        </div>

        {/* 颜色选择 */}
        <div style={styles.section}>
          <label style={styles.label}>粒子颜色</label>
          <div style={styles.colorGroup}>
            <input
              type="color"
              value={particleColor}
              onChange={(e) => setParticleColor(e.target.value)}
              style={styles.colorPicker}
            />
            <input
              type="text"
              value={particleColor}
              onChange={(e) => setParticleColor(e.target.value)}
              style={styles.colorInput}
            />
          </div>
        </div>

        {/* 状态显示 */}
        <div style={styles.statusSection}>
          <div style={styles.statusRow}>
            <span style={styles.statusLabel}>摄像头状态</span>
            <div style={styles.statusValue}>
              <div style={{
                ...styles.statusDot,
                backgroundColor: cameraReady ? '#4ade80' : '#fbbf24'
              }} />
              <span style={{
                ...styles.statusText,
                color: cameraReady ? '#4ade80' : '#fbbf24'
              }}>
        {!isCameraOn
          ? '摄像头已关闭'
          : cameraReady
            ? '已连接'
            : cameraError || '等待授权'}
              </span>
            </div>
          </div>
          <div style={styles.statusRow}>
            <span style={styles.statusLabel}>手势检测</span>
            <div style={styles.statusValue}>
              <div style={{
                ...styles.statusDot,
                backgroundColor: isHandDetected ? '#4ade80' : '#6b7280'
              }} />
              <span style={{
                ...styles.statusText,
                color: isHandDetected ? '#4ade80' : '#6b7280'
              }}>
                {isHandDetected ? `张开度: ${(handOpenness * 100).toFixed(0)}%` : '未检测'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 视频预览 */}
      <div style={styles.videoContainer}>
        {!isCameraOn ? (
          <div style={styles.videoPlaceholder}>
            <div style={styles.placeholderIcon}>📷</div>
            <div style={styles.placeholderText}>摄像头已关闭</div>
          </div>
        ) : (
          <>
            <video
              ref={videoRef}
              style={styles.video}
              playsInline
              muted
              autoPlay
            />
            {!cameraReady || cameraError || showCameraPrompt ? (
              <div style={styles.videoOverlay}>
                {showCameraPrompt && !cameraError && (
                  <div style={styles.placeholderText}>正在请求摄像头权限...</div>
                )}
                {cameraError && (
                  <>
                    <div style={{ ...styles.placeholderText, color: '#ef4444' }}>{cameraError}</div>
                    <button
                      onClick={() => window.location.reload()}
                      style={styles.retryButton}
                    >
                      重试
                    </button>
                  </>
                )}
              </div>
            ) : null}
            <div style={styles.videoLabel}>📷 手势识别</div>
          </>
        )}
      </div>

      <canvas ref={canvasRef} style={{ display: 'none' }} />

      {/* 使用说明 */}
      <div style={styles.instructions}>
        <h3 style={styles.instructionsTitle}>
          <span>👋</span> 使用说明
        </h3>
        <p style={styles.instructionsText}>
          将手放在摄像头前，<span style={styles.highlight}>张开手掌</span>使粒子扩散，
          <span style={{...styles.highlight, color: '#a78bfa'}}>握紧拳头</span>使粒子聚合。粒子将实时响应您的手势变化。
        </p>
      </div>
    </div>
  );
};

const styles = {
  container: {
    position: 'relative',
    width: '100%',
    height: '100vh',
    background: 'linear-gradient(to bottom, #111827, #000000)',
    overflow: 'hidden',
    fontFamily: 'Arial, sans-serif'
  },
  canvas: {
    width: '100%',
    height: '100%',
    pointerEvents: 'none'
  },
  controlPanel: {
    position: 'absolute',
    top: '24px',
    left: '24px',
    backgroundColor: 'rgba(17, 24, 39, 0.8)',
    backdropFilter: 'blur(10px)',
    borderRadius: '16px',
    padding: '24px',
    boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.3)',
    border: '1px solid #374151',
    maxWidth: '400px',
    width: '100%',
    zIndex: 10
  },
  title: {
    fontSize: '24px',
    fontWeight: 'bold',
    color: 'white',
    marginBottom: '16px',
    display: 'flex',
    alignItems: 'center',
    gap: '8px'
  },
  titleIcon: {
    color: '#60a5fa'
  },
  section: {
    marginBottom: '20px'
  },
  label: {
    fontSize: '14px',
    color: '#d1d5db',
    fontWeight: '500',
    marginBottom: '8px',
    display: 'block'
  },
  buttonGroup: {
    display: 'flex',
    gap: '8px'
  },
  button: {
    flex: 1,
    padding: '10px 16px',
    borderRadius: '8px',
    fontWeight: '500',
    border: 'none',
    cursor: 'pointer',
    transition: 'all 0.3s',
    backgroundColor: '#374151',
    color: '#d1d5db',
    fontSize: '14px'
  },
  buttonActive: {
    color: 'white',
    boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.3)'
  },
  buttonActiveNebula: {
    backgroundColor: '#3b82f6'
  },
  buttonActiveHeart: {
    backgroundColor: '#ec4899'
  },
  slider: {
    width: '100%',
    height: '8px',
    backgroundColor: '#374151',
    borderRadius: '8px',
    outline: 'none',
    cursor: 'pointer',
    appearance: 'none',
    WebkitAppearance: 'none'
  },
  colorGroup: {
    display: 'flex',
    gap: '8px',
    alignItems: 'center'
  },
  colorPicker: {
    width: '48px',
    height: '48px',
    borderRadius: '8px',
    cursor: 'pointer',
    border: '2px solid #4b5563'
  },
  colorInput: {
    flex: 1,
    backgroundColor: '#374151',
    color: 'white',
    padding: '10px 12px',
    borderRadius: '8px',
    border: '1px solid #4b5563',
    outline: 'none',
    fontSize: '14px'
  },
  statusSection: {
    paddingTop: '16px',
    borderTop: '1px solid #374151'
  },
  statusRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: '8px'
  },
  statusLabel: {
    fontSize: '14px',
    color: '#d1d5db'
  },
  statusValue: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px'
  },
  statusDot: {
    width: '8px',
    height: '8px',
    borderRadius: '50%',
    animation: 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite'
  },
  statusText: {
    fontSize: '14px',
    fontWeight: '500'
  },
  videoContainer: {
    position: 'absolute',
    top: '24px',
    right: '24px',
    backgroundColor: 'rgba(17, 24, 39, 0.8)',
    backdropFilter: 'blur(10px)',
    borderRadius: '12px',
    overflow: 'hidden',
    border: '1px solid #374151',
    boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.3)',
    zIndex: 10
  },
  video: {
    width: '192px',
    height: '144px',
    objectFit: 'cover'
  },
  videoLabel: {
    position: 'absolute',
    bottom: '8px',
    left: '8px',
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    padding: '4px 8px',
    borderRadius: '4px',
    fontSize: '12px',
    color: 'white'
  },
  videoOverlay: {
    position: 'absolute',
    inset: 0,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    padding: '8px',
    textAlign: 'center'
  },
  videoPlaceholder: {
    width: '192px',
    height: '144px',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1f2937',
    color: '#9ca3af',
    padding: '16px'
  },
  placeholderIcon: {
    fontSize: '36px',
    marginBottom: '8px'
  },
  placeholderText: {
    fontSize: '12px',
    textAlign: 'center'
  },
  retryButton: {
    marginTop: '8px',
    padding: '6px 12px',
    backgroundColor: '#3b82f6',
    color: 'white',
    fontSize: '12px',
    borderRadius: '4px',
    border: 'none',
    cursor: 'pointer'
  },
  instructions: {
    position: 'absolute',
    bottom: '24px',
    left: '24px',
    backgroundColor: 'rgba(17, 24, 39, 0.8)',
    backdropFilter: 'blur(10px)',
    borderRadius: '12px',
    padding: '16px',
    border: '1px solid #374151',
    maxWidth: '400px',
    zIndex: 10
  },
  instructionsTitle: {
    color: 'white',
    fontWeight: '600',
    marginBottom: '8px',
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    fontSize: '16px'
  },
  instructionsText: {
    fontSize: '14px',
    color: '#d1d5db',
    lineHeight: '1.6'
  },
  highlight: {
    color: '#60a5fa',
    fontWeight: '500'
  }
};

export default ParticleSystem3D;
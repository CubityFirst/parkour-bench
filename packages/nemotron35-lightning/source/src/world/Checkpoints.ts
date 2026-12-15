import * as THREE from 'three';

export class Checkpoints {
  private scene: THREE.Scene;
  private checkpoints: THREE.Vector3[];
  private activeCheckpointIndex: number;
  private checkpointMarkers: THREE.Group[];
  private finishLine: THREE.Group;
  private finishTrigger: THREE.Mesh;
  
  constructor(scene: THREE.Scene, player: any) {
    this.scene = scene;
    this.checkpoints = [];
    this.activeCheckpointIndex = 0;
    this.checkpointMarkers = [];
    this.finishLine = new THREE.Group();
    this.finishTrigger = new THREE.Mesh();
    
    scene.add(this.finishLine);
  }
  
  /** Set the initial checkpoint sequence */
  public initializeCheckpoints(positions: THREE.Vector3[]): void {
    this.checkpoints = positions;
    this.createCheckpointMarkers();
  }
  
  /** Create visual markers for checkpoints */
  private createCheckpointMarkers(): void {
    for (let i = 0; i < this.checkpoints.length; i++) {
      const cp = this.checkpoints[i];
      
      // Sphere marker
      const geometry = new THREE.SphereGeometry(0.5, 16, 16);
      const material = new THREE.MeshStandardMaterial({ 
        color: i === 0 ? 0x00ff00 : 0x0099ff,
        emissive: 0x003333,
      });
      const marker = new THREE.Mesh(geometry, material);
      marker.position.copy(cp);
      marker.position.y = 0.5;
      marker.visible = false;
      
      // Number label
      const labelMaterial = new THREE.MeshBasicMaterial({ 
        color: 0xffffff,
        transparent: true,
        opacity: 0.8,
      });
      const labelGeometry = new THREE.PlaneGeometry(2, 1);
      const label = new THREE.Mesh(labelGeometry, labelMaterial);
      label.position.set(0, 1.5, 0);
      label.rotation.x = -Math.PI / 2;
      label.userData = { checkpointIndex: i };
      
      const markerGroup = new THREE.Group();
      markerGroup.add(marker);
      markerGroup.add(label);
      markerGroup.userData = { checkpointIndex: i };
      
      this.scene.add(markerGroup);
      this.checkpointMarkers.push(markerGroup);
    }
  }
  
  /** Activate a checkpoint (called when player touches it) */
  public activateCheckpoint(position: THREE.Vector3): void {
    // Find nearest checkpoint
    let nearestIndex = 0;
    let nearestDist = Infinity;
    
    for (let i = 0; i < this.checkpoints.length; i++) {
      const dist = position.distanceTo(this.checkpoints[i]);
      if (dist < nearestDist) {
        nearestDist = dist;
        nearestIndex = i;
      }
    }
    
    // Only activate if it's the next expected checkpoint or any checkpoint ahead
    if (nearestIndex >= this.activeCheckpointIndex) {
      this.activeCheckpointIndex = nearestIndex + 1;
      
      // Show marker
      if (this.checkpointMarkers[nearestIndex]) {
        this.checkpointMarkers[nearestIndex].visible = true;
      }
      
      // Trigger checkpoint sound/event
      console.log(`Checkpoint ${nearestIndex + 1} activated!`);
      
      // If last checkpoint activated, set finish line
      if (nearestIndex === this.checkpoints.length - 1) {
        this.setFinishLine();
      }
    }
  }
  
  /** Set the finish line at the last checkpoint position */
  private setFinishLine(): void {
    if (this.checkpoints.length === 0) return;
    
    const finalCp = this.checkpoints[this.checkpoints.length - 1];
    
    // Finish line geometry
    const lineGeo = new THREE.BoxGeometry(10, 0.2, 1);
    const lineMat = new THREE.MeshStandardMaterial({ color: 0xff0000 });
    const line = new THREE.Mesh(lineGeo, lineMat);
    line.position.copy(finalCp);
    line.position.y = 0.1;
    this.finishLine.add(line);
    
    // "FINISH" text/indicator
    const textGeo = new THREE.PlaneGeometry(8, 2);
    const textMat = new THREE.MeshBasicMaterial({ color: 0xff0000 });
    const text = new THREE.Mesh(textGeo, textMat);
    text.position.copy(finalCp);
    text.position.y = 2;
    text.rotation.x = -Math.PI / 2;
    this.finishLine.add(text);
    
    // Make finish trigger
    const triggerGeo = new THREE.BoxGeometry(20, 1, 20);
    const triggerMat = new THREE.MeshBasicMaterial({ color: 0xff0000, opacity: 0, transparent: true });
    this.finishTrigger = new THREE.Mesh(triggerGeo, triggerMat);
    this.finishTrigger.position.copy(finalCp);
    this.finishTrigger.position.y = 0.5;
    this.finishTrigger.userData = { type: 'finish' };
    this.scene.add(this.finishTrigger);
  }
  
  /** Check if player crossed the finish line */
  public checkFinish(position: THREE.Vector3): boolean {
    if (!this.finishTrigger) return false;
    
    // Simple distance check
    const dist = position.distanceTo(this.finishTrigger.position);
    return dist < 10; // Within 10 units of finish trigger
  }
  
  /** Get current checkpoint index */
  public getCurrentCheckpointIndex(): number {
    return this.activeCheckpointIndex;
  }
  
  /** Get best time (from localStorage) */
  public getBestTime(): number | null {
    const stored = localStorage.getItem('parkour-best-time');
    return stored ? parseFloat(stored) : null;
  }
  
  /** Save best time */
  public saveBestTime(time: number): void {
    localStorage.setItem('parkour-best-time', time.toString());
  }
  
  dispose(): void {
    this.checkpointMarkers.forEach(marker => this.scene.remove(marker));
    this.scene.remove(this.finishLine);
    this.scene.remove(this.finishTrigger);
  }
}
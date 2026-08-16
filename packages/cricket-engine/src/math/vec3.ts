export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export const vec3 = (x = 0, y = 0, z = 0): Vec3 => ({ x, y, z });

export const addVec3 = (left: Vec3, right: Vec3): Vec3 =>
  vec3(left.x + right.x, left.y + right.y, left.z + right.z);

export const scaleVec3 = (value: Vec3, scalar: number): Vec3 =>
  vec3(value.x * scalar, value.y * scalar, value.z * scalar);

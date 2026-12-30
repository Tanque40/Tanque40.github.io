'use client'

import { useGLTF } from '@react-three/drei'
import { useMemo } from 'react'
import type { Material, Mesh, MeshStandardMaterial, SkinnedMesh } from 'three'
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js'

const AVATAR = '/models/avatar.glb'
const MACUAHUITL = '/models/macuahuitl.glb'

export const WEAPON_SCALE = 1.15
/** Distancia del pomo al puño. */
export const HOLD = 0.11 * WEAPON_SCALE

function useModel(url: string, flatShading: boolean) {
	const { scene } = useGLTF(url, false, false)
	return useMemo(() => {
		const copy = SkeletonUtils.clone(scene)
		copy.traverse((node) => {
			const mesh = node as Mesh
			if (!mesh.isMesh) return
			mesh.castShadow = true
			mesh.receiveShadow = true
			// Los huesos sacan la malla de su caja original: siempre se dibuja.
			if ((mesh as unknown as SkinnedMesh).isSkinnedMesh) mesh.frustumCulled = false
			if (flatShading) {
				const material = (mesh.material as Material).clone() as MeshStandardMaterial
				material.flatShading = true
				mesh.material = material
			}
		})
		return copy
	}, [scene, flatShading])
}

export const useAvatar = () => useModel(AVATAR, true)
export const useMacuahuitl = () => useModel(MACUAHUITL, false)

useGLTF.preload(AVATAR, false, false)
useGLTF.preload(MACUAHUITL, false, false)

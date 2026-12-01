package com.example.neckguardian.content

import com.example.neckguardian.domain.TrainingEnvironment
import com.pico.spatial.core.ecs.*
import com.pico.spatial.core.ecs.resource.*
import com.pico.spatial.core.math.*
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

/** Owns the modeled environment's resources until its Stage root has been destroyed. */
internal class TrainingEnvironmentScene(val entity:Entity,private val resources:List<Resource>):AutoCloseable {
    override fun close() { resources.asReversed().forEach {it.close()} }
}

internal suspend fun createTrainingEnvironment(environment:TrainingEnvironment,owner:Entity):TrainingEnvironmentScene? {
    val asset=environment.modelAsset?:return null
    return loadEnvironmentScene(asset,requireNotNull(environment.lightingAsset),owner,environment)
}

/** Meter-scale authored scene. Unlike a distant panorama, never follow head translation. */
private suspend fun loadEnvironmentScene(asset:String,lightingAsset:String,owner:Entity,environment:TrainingEnvironment):TrainingEnvironmentScene {
    val resources=mutableListOf<Resource>()
    var scene:Entity?=null
    try {
        scene=Entity.loadSuspend("asset://$asset")
        lateinit var ibl:TextureResource
        withContext(Dispatchers.IO) {
            ibl=TextureResource.load(lightingAsset,LoadType.FROM_ASSETS,ImageBasedLightingGenerationOption().apply {textureEncoding=TextureEncoding.SRGB})
            resources.add(ibl)
        }
        scene.components.set(StageEnvironmentLightingComponent(ImageBasedLightSource.Single(ibl),8f,Quat()))
        // One warm key light restores modeled surfaces; IBL remains the ambient baseline.
        // Local -Z is the ray direction; study uses its lower authored window-light angle.
        val daylight=Entity()
        daylight.components.set(DirectionalLightComponent(Color4(1f,.93f,.80f,1f),2000f,false))
        daylight.transform().setEulerAngles(EulerAngles(pitch=environment.sunPitchDegrees,yaw=environment.sunYawDegrees))
        scene.addChild(daylight)
        owner.addChild(scene)
        android.util.Log.i("NeckGuardian","Environment geometry loaded: asset=$asset, bounds=${scene.getVisualBounds(owner)}, ibl=${ibl.valid}, sunPitch=${environment.sunPitchDegrees}, sunYaw=${environment.sunYawDegrees}")
        return TrainingEnvironmentScene(scene,resources)
    } catch(failure:Throwable) {
        scene?.destroy()
        resources.asReversed().forEach {it.close()}
        throw failure
    }
}

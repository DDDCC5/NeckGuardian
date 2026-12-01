package com.example.neckguardian.domain

import org.junit.Assert.*
import org.junit.Test

class EnvironmentSettingsTest {
    @Test fun firstUseRemainsRealAndQuiet() {
        val settings=FlightEnvironmentSettings()
        assertEquals(TrainingEnvironment.REAL,settings.environmentFor("flight"))
        assertNull(settings.ambientPath("flight"))
    }
    @Test fun damagedOrUnknownPreferenceNeverOpensAnUnexpectedEnvironment() {
        for(value in listOf(null,"", "unknown", "../forest", "FOREST")) assertEquals(TrainingEnvironment.REAL,TrainingEnvironment.fromId(value))
        TrainingEnvironment.entries.forEach {assertEquals(it,TrainingEnvironment.fromId(it.id))}
    }
    @Test fun selectedVirtualFlightNeverLeaksIntoDeskOrMovementActivities() {
        val settings=FlightEnvironmentSettings(TrainingEnvironment.FOREST,true)
        assertEquals(TrainingEnvironment.FOREST,settings.environmentFor("flight"))
        for(kind in listOf("tower","extension","lateral","health","")) {
            assertEquals(TrainingEnvironment.REAL,settings.environmentFor(kind))
            assertNull(settings.ambientPath(kind))
        }
    }
    @Test fun enabledSoundUsesOnlyTheSelectedVirtualFlightAsset() {
        for(environment in TrainingEnvironment.entries) {
            val enabled=FlightEnvironmentSettings(environment,true)
            val expected=if(environment==TrainingEnvironment.REAL) null else "environments/${environment.id}.wav"
            assertEquals(expected,enabled.ambientPath("flight"))
            assertNull(enabled.copy(ambienceEnabled=false).ambientPath("flight"))
        }
    }
    @Test fun everyVirtualEnvironmentUsesItsApprovedModelWithoutPanoramaFallback() {
        assertNull(TrainingEnvironment.REAL.modelAsset)
        assertNull(TrainingEnvironment.REAL.lightingAsset)
        for(environment in listOf(TrainingEnvironment.LAKE,TrainingEnvironment.FOREST,TrainingEnvironment.STUDY)) {
            val expected="environments/${environment.id}-v7.glb"
            assertEquals(expected,environment.modelAsset)
            assertEquals("environments/${environment.id}.png",environment.lightingAsset)
        }
    }
    @Test fun studyKeyDirectionMatchesItsBakedWindowOpenings() {
        val pitch=Math.toRadians(TrainingEnvironment.STUDY.sunPitchDegrees.toDouble())
        val yaw=Math.toRadians(TrainingEnvironment.STUDY.sunYawDegrees.toDouble())
        val magnitude=kotlin.math.sqrt(18.0*18.0+22.0*22.0+35.0*35.0)
        // Independent authored light ray: from (-18,22,-35) toward the origin.
        assertEquals(18.0/magnitude,-kotlin.math.sin(yaw)*kotlin.math.cos(pitch),.00001)
        assertEquals(-22.0/magnitude,kotlin.math.sin(pitch),.00001)
        assertEquals(35.0/magnitude,-kotlin.math.cos(yaw)*kotlin.math.cos(pitch),.00001)
        assertEquals(TrainingEnvironment.LAKE.sunPitchDegrees,TrainingEnvironment.FOREST.sunPitchDegrees,0f)
        assertEquals(TrainingEnvironment.LAKE.sunYawDegrees,TrainingEnvironment.FOREST.sunYawDegrees,0f)
    }
    @Test fun speechDucksAndThenRestoresTheEnvironmentWithoutMutingIt() {
        assertEquals(1f,ambientGain(false),0f)
        assertTrue(ambientGain(true)>0f)
        assertTrue(ambientGain(true)<ambientGain(false))
        assertEquals(1f,ambientGain(false),0f)
    }
}

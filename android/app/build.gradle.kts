plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "com.abshdy.app"
    compileSdk = 36

    defaultConfig {
        applicationId = "com.abshdy.app"
        minSdk = 26
        targetSdk = 36
        versionCode = 120
        versionName = "120.0"
    }

    buildTypes {
        release {
            isMinifyEnabled = false
        }
    }
}

package dev.expolab

import io.github.expo.modules.v2.ExpoModule
import io.github.expo.modules.v2.JS
import io.github.expo.modules.v2.Module
import io.github.expo.modules.v2.react.reactContextOrNull

@ExpoModule("Lab")
class LabModule : Module() {
  private external fun installNative(runtime: Long): String

  @JS
  fun install(): String {
    System.loadLibrary("lab")
    val ptr = reactContextOrNull?.javaScriptContextHolder?.get() ?: 0L
    check(ptr != 0L)
    return installNative(ptr)
  }

  @JS
  fun add(a: Double, b: Double): Double = a + b

  @JS
  fun sum(bytes: ByteArray): Double {
    var total = 0L
    for (b in bytes) total += (b.toInt() and 255)
    return total.toDouble()
  }
}

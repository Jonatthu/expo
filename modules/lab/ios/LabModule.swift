import ExpoModulesCore

@ExpoModule("Lab")
public final class LabModule: Module {
  @JS
  func install() throws -> String {
    guard let context = self.appContext else { return "No Expo context" }
    return try context.runtime.withUnsafePointee { pointer in
      String(cString: labInstall(pointer))
    }
  }

  @JS
  func add(_ a: Double, _ b: Double) -> Double { a + b }

  @JS
  func sum(_ bytes: borrowing JavaScriptArrayBuffer) -> Double {
    guard bytes.size > 0 else { return 0 }
    let view = UnsafeBufferPointer(start: bytes.data(), count: bytes.size)
    return Double(view.reduce(UInt64(0)) { $0 &+ UInt64($1) })
  }
}

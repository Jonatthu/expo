#include <ExpoModulesCore/RustModule.h>
#include <NitroModules/HybridObject.hpp>
#include <NitroModules/JSIConverter+ArrayBuffer.hpp>
#include <numeric>
#include <stdexcept>
#ifdef __ANDROID__
#include <jni.h>
#endif

namespace jsi = facebook::jsi;
using namespace margelo::nitro;

extern "C" expo::rust::Module expo_rust_math();

namespace {
double add(double a, double b) { return a + b; }
double sum(const uint8_t* p, size_t n) {
  if (!n) return 0;
  return static_cast<double>(std::accumulate(p, p + n, uint64_t{0}));
}

jsi::Object cppMath(jsi::Runtime& rt) {
  jsi::Object module(rt);
  expo::defineSyncFunction(rt, module, "add", add);
  expo::defineSyncFunction(rt, module, "sum", +[](expo::BorrowedBytes bytes) {
    return sum(bytes.data, bytes.size);
  });
  return module;
}

class Control final : public HybridObject {
public:
  Control() : HybridObject("LabControl") {}
  double plus(double a, double b) { return add(a, b); }
  double checksum(const std::shared_ptr<ArrayBuffer>& bytes) {
    return sum(bytes->data(), bytes->size());
  }
  void loadHybridMethods() override {
    HybridObject::loadHybridMethods();
    registerHybrids(this, [](Prototype& proto) {
      proto.registerHybridMethod("add", &Control::plus);
      proto.registerHybridMethod("sum", &Control::checksum);
    });
  }
};

template<auto Plus, auto Sum>
jsi::Object makeModule(jsi::Runtime& rt) {
  jsi::Object module(rt);
  module.setProperty(rt, "add", jsi::Function::createFromHostFunction(
    rt, jsi::PropNameID::forAscii(rt, "add"), 2,
    [](jsi::Runtime& rt, const jsi::Value&, const jsi::Value* args, size_t count) -> jsi::Value {
      if (count != 2 || !args[0].isNumber() || !args[1].isNumber())
        throw jsi::JSError(rt, "Expected two numbers");
      return Plus(args[0].getNumber(), args[1].getNumber());
    }));
  module.setProperty(rt, "sum", jsi::Function::createFromHostFunction(
    rt, jsi::PropNameID::forAscii(rt, "sum"), 1,
    [](jsi::Runtime& rt, const jsi::Value&, const jsi::Value* args, size_t count) -> jsi::Value {
      if (count != 1 || !args[0].isObject())
        throw jsi::JSError(rt, "Expected one ArrayBuffer");
      auto obj = args[0].asObject(rt);
      if (!obj.isArrayBuffer(rt)) throw jsi::JSError(rt, "Expected an ArrayBuffer");
      auto buffer = std::move(obj).getArrayBuffer(rt);
      auto n = buffer.size(rt);
      auto p = buffer.data(rt);
      if (n && !p) throw jsi::JSError(rt, "Detached ArrayBuffer");
      return Sum(p, n);
    }));
  return module;
}
}

extern "C" const char* labInstall(void* ptr) {
  static thread_local std::string error;
  if (!ptr) return "No runtime";
  try {
    auto& rt = *static_cast<jsi::Runtime*>(ptr);
    expo::registerCppModule(rt, "LabCpp", cppMath);
    expo::registerRustModule<expo_rust_math>(rt, "RustMath");
    if (expo::registerCppModule(rt, "LabCpp", makeModule<add, sum>))
      return "Duplicate registration succeeded";
    rt.global().setProperty(rt, "labNitro", std::make_shared<Control>()->toObject(rt));
    rt.global().setProperty(rt, "labRaw", makeModule<add, sum>(rt));
    return "";
  } catch (const std::exception& e) {
    error = e.what();
    return error.c_str();
  } catch (...) { return "Unknown installation error"; }
}

#ifdef __ANDROID__
extern "C" JNIEXPORT jstring JNICALL
Java_dev_expolab_LabModule_installNative(JNIEnv* env, jobject, jlong ptr) {
  return env->NewStringUTF(labInstall(reinterpret_cast<void*>(ptr)));
}
#endif

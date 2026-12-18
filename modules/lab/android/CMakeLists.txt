cmake_minimum_required(VERSION 3.22)
project(Lab)
set(CMAKE_CXX_STANDARD 20)
find_package(ReactAndroid REQUIRED CONFIG)
find_package(react-native-nitro-modules REQUIRED CONFIG)
add_library(lab SHARED ../cpp/Lab.cpp)
target_include_directories(lab PRIVATE ../../../node_modules/expo-modules-core/common/cpp/include)
target_link_libraries(lab PRIVATE ReactAndroid::jsi ReactAndroid::reactnative
  react-native-nitro-modules::NitroModules
  log)
include(../../../node_modules/expo-modules-core/rust/ExpoRust.cmake)
expo_link_rust(lab ../rust expo_math)

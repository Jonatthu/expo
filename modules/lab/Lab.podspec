Pod::Spec.new do |s|
  s.name = 'Lab'
  s.version = '1.0.0'
  s.summary = 'Local JSI benchmark'
  s.description = s.summary
  s.author = 'Module Lab'
  s.homepage = 'https://expo.dev'
  s.license = 'MIT'
  s.source = { :path => '.' }
  s.platform = :ios, '16.4'
  s.dependency 'ExpoModulesCore'
  s.dependency 'NitroModules'
  s.source_files = 'ios/*.{swift,h}', 'cpp/Lab.cpp'
  s.pod_target_xcconfig = { 'HEADER_SEARCH_PATHS' => '$(inherited) $(PODS_TARGET_SRCROOT)/../../node_modules/expo-modules-core/common/cpp/include', 'DEFINES_MODULE' => 'YES', 'CLANG_CXX_LANGUAGE_STANDARD' => 'c++20' }
  s.vendored_frameworks = 'rust/ComputeRust.xcframework'
  install_modules_dependencies(s)
end

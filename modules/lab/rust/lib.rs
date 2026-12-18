#![no_std]
#[panic_handler]
fn panic(_: &core::panic::PanicInfo) -> ! {
    unsafe { abort() }
}
unsafe extern "C" {
    fn abort() -> !;
}

#[unsafe(no_mangle)]
pub extern "C" fn lab_add(a: f64, b: f64) -> f64 {
    a + b
}

/// # Safety
/// For nonempty input the caller must supply len readable bytes stable until return.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn lab_sum(ptr: *const u8, len: usize) -> f64 {
    if len == 0 {
        return 0.0;
    }
    let bytes = unsafe { core::slice::from_raw_parts(ptr, len) };
    bytes.iter().map(|&v| v as u64).sum::<u64>() as f64
}

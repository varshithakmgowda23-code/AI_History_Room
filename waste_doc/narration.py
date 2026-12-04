import asyncio, edge_tts, os, sys

VOICE = sys.argv[1] if len(sys.argv) > 1 else "en-IN-PrabhatNeural"
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "audio")
os.makedirs(OUT, exist_ok=True)

LINES = {
 "s1": "Every day, institutions such as colleges, universities, hospitals, schools and offices generate significant amounts of waste. Managing this waste responsibly is essential for protecting public health, conserving natural resources and maintaining a clean environment. This systematic process is known as Institutional Waste Management.",
 "s2": "Waste is generated from several sources within institutions. Canteens produce food and packaging waste, classrooms generate paper and stationery waste, laboratories generate specialised waste, and offices contribute electronic and paper waste. Hospitals also generate biomedical waste that requires special handling and treatment.",
 "s3": "The first and most important step is waste segregation. Waste must be separated at its source into appropriate categories. Wet waste, such as leftover food and vegetable peels, is collected separately from dry recyclable materials like paper, plastic and metal. Biomedical and hazardous waste must be collected in designated containers according to safety regulations. Proper segregation makes recycling and treatment more effective.",
 "s4": "After segregation, waste is collected through an organised collection system. Housekeeping staff transport the different waste categories separately to designated storage and processing areas. Proper collection and transportation prevent contamination, reduce health risks and ensure safe waste handling.",
 "s5": "Proper treatment and recycling help convert waste into valuable resources. Organic waste can be converted into compost for gardening and landscaping. Paper and plastic can be recycled into new products. Electronic waste must be sent to authorised recyclers for safe recovery of materials. Biomedical and hazardous waste require specialised treatment and disposal through authorised facilities.",
 "s6": "Materials that can be reused or recycled are recovered, while compost supports campus gardening and landscaping. Remaining waste that cannot be recovered is sent for appropriate disposal. Hazardous and biomedical waste must always follow prescribed treatment and disposal procedures.",
 "s7": "Institutional waste management is not just about disposing of waste. It is about reducing waste generation, reusing resources, recycling materials and protecting our environment. Through collective responsibility and sustainable practices, every institution can move towards a cleaner, healthier and greener future. Let's work together towards a zero-waste campus.",
}
RATES = dict(a.split("=") for a in sys.argv[2:]) if len(sys.argv) > 2 else {}

async def main():
    only = os.environ.get("ONLY", "").split(",")
    for k, t in LINES.items():
        if only != [""] and k not in only:
            continue
        rate = RATES.get(k, "+0%")
        for attempt in range(8):
            try:
                await edge_tts.Communicate(t, VOICE, rate=rate).save(os.path.join(OUT, f"{k}.mp3"))
                break
            except Exception as e:
                print("retry", k, attempt, type(e).__name__)
                await asyncio.sleep(4 + attempt * 3)
        else:
            raise SystemExit(f"failed {k}")
        print("saved", k, rate)

asyncio.run(main())
